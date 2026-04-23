import type { LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";
import type {
  PrtyBuildingDto,
  PrtyFacilityDto,
  PrtyFloorDto,
  PrtyUnitDto,
  PrtyUnitTypeDto,
} from "@property-management/shared/types/prty-api.types";
import {
  clusterBlocksByUnit,
  clusterUnitId,
  isBookableCluster,
} from "./group-units";
import type { BlockUnitData } from "@property-management/features/floor-plan/floor-plan.types";
import { buildDaySlots } from "./slots";
import type { UnitAvailability } from "../types";

export type LoadedFloorTab = {
  id: string;
  floorTitle: string;
  floorSubtitle: string;
  projectName?: string;
  buildingName?: string;
  buildingId: number;
  projectId?: number;
  layout: LayoutJSON;
  availability: UnitAvailability[];
};

const TYPE_RATE_THB: Record<string, number> = {
  hot_desk: 120,
  dedicated_desk: 200,
  meeting_room: 350,
  private_office: 450,
  event_space: 800,
  phone_booth: 80,
};

function hourlyRate(unit: PrtyUnitDto | undefined, typeName: string): number {
  if (unit?.totalAreaSqm != null && unit.totalAreaSqm > 0) {
    return Math.max(80, Math.round(Number(unit.totalAreaSqm) * 6));
  }
  return TYPE_RATE_THB[typeName.trim().toLowerCase().replaceAll(" ", "_")] ?? 200;
}

function amenitiesForType(typeName: string): string[] {
  const key = typeName.trim().toLowerCase().replaceAll(" ", "_");
  const base: Record<string, string[]> = {
    hot_desk: ["Wi-Fi", "Power outlets", "Locker"],
    dedicated_desk: ["Wi-Fi", "Monitor", "Locker"],
    meeting_room: ["Wi-Fi", "TV screen", "Whiteboard"],
    private_office: ["Wi-Fi", "AC control", "Lockable"],
    event_space: ["Wi-Fi", "Sound system", "Stage area"],
    phone_booth: ["Wi-Fi", "Soundproof"],
  };
  return base[key] ?? ["Wi-Fi"];
}

function resolvePrtyUnit(uid: string | null, units: PrtyUnitDto[]): PrtyUnitDto | undefined {
  if (!uid) return undefined;
  if (uid.startsWith("code:")) {
    const code = uid.slice(5);
    return units.find((u) => u.code === code);
  }
  return units.find((u) => u.code === uid || String(u.id) === uid);
}

function legacyLayoutOffersBooking(ud: BlockUnitData): boolean {
  const raw = ud as unknown as { is_bookable?: boolean; is_reservable?: boolean };
  if (typeof raw.is_bookable !== "boolean" && typeof raw.is_reservable !== "boolean") {
    return false;
  }
  return raw.is_bookable !== false && raw.is_reservable !== false;
}

function mapUnitStatusToAvailability(
  u: PrtyUnitDto | undefined,
  ud: BlockUnitData | null | undefined,
): UnitAvailability["status"] {
  if (u?.status === "MAINTENANCE" || ud?.status === "MAINTENANCE") return "maintenance";
  if (u?.status === "DISABLED" || ud?.status === "DISABLED") return "booked";

  if (u != null) {
    const apiOffered =
      u.rentable === true ||
      u.bookable === true ||
      u.reservable === true;
    if (!apiOffered) return "booked";
    return "available";
  }

  if (ud != null) {
    const layoutOffered =
      ud.booking_mode === "bookable" ||
      ud.booking_mode === "rentable" ||
      legacyLayoutOffersBooking(ud);
    if (!layoutOffered) return "booked";
    return "available";
  }

  return "booked";
}

/**
 * Build per-unit availability for the floor map + booking.
 * `unit_id` matches {@link clusterUnitId} keys; `booking_unit_code` is sent to bookings API as `unitId`.
 */
export function buildAvailabilityForFloor(
  layout: LayoutJSON,
  unitsOnFloor: PrtyUnitDto[],
  unitTypesById: Map<number, PrtyUnitTypeDto>,
): UnitAvailability[] {
  const clusters = clusterBlocksByUnit(layout);
  const out: UnitAvailability[] = [];

  for (const [, blocks] of clusters) {
    if (blocks.every((b) => b.unit_data === null)) continue;
    const uid = clusterUnitId(blocks);
    if (!uid) continue;

    const u = resolvePrtyUnit(uid, unitsOnFloor);
    const ud = blocks[0]?.unit_data;
    const typeId = u?.unitTypeId ?? ud?.unitTypeId ?? undefined;
    const resolvedTypeName =
      (typeId != null ? unitTypesById.get(typeId)?.type : undefined) ??
      ud?.unitTypeName ??
      u?.type ??
      ud?.type ??
      "Space";
    let status = mapUnitStatusToAvailability(u, ud);
    if (!isBookableCluster(blocks)) status = "booked";
    const slots =
      status === "maintenance" || status === "booked"
        ? buildDaySlots(HOURS_ALL_UNAVAILABLE)
        : buildDaySlots([]);

    const bookingCode = u?.code ?? (uid.startsWith("code:") ? uid.slice(5) : uid);

    out.push({
      unit_id: uid,
      prty_unit_id: u?.id,
      booking_unit_code: bookingCode,
      status,
      available_slots: slots,
      price_per_hour: hourlyRate(u, resolvedTypeName),
      amenities: amenitiesForType(resolvedTypeName),
      images: [],
      need_approval: u?.needApproval ?? ud?.need_approval ?? false,
    });
  }

  return out;
}

/** Force all slots unavailable (maintenance / booked). */
const HOURS_ALL_UNAVAILABLE = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

export function parseFloorLayout(layoutRaw: string | undefined): LayoutJSON | null {
  if (!layoutRaw || !String(layoutRaw).trim()) return null;
  try {
    const parsed = JSON.parse(layoutRaw) as LayoutJSON;
    if (!parsed?.blocks || !Array.isArray(parsed.blocks)) return null;
    if (!parsed.canvas) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildFloorTabs(
  floors: PrtyFloorDto[],
  buildingsById: Map<number, PrtyBuildingDto>,
  units: PrtyUnitDto[],
  unitTypes: PrtyUnitTypeDto[],
): LoadedFloorTab[] {
  const unitTypesById = new Map<number, PrtyUnitTypeDto>();
  for (const t of unitTypes) {
    if (t.id != null) unitTypesById.set(t.id, t);
  }

  const unitsByFloor = new Map<number, PrtyUnitDto[]>();
  for (const u of units) {
    const fid = u.floorId;
    if (fid == null) continue;
    if (!unitsByFloor.has(fid)) unitsByFloor.set(fid, []);
    unitsByFloor.get(fid)!.push(u);
  }

  const tabs: LoadedFloorTab[] = [];
  const sorted = [...floors].sort((a, b) => {
    const ba = a.buildingId ?? 0;
    const bb = b.buildingId ?? 0;
    if (ba !== bb) return ba - bb;
    return (a.floorNumber ?? 0) - (b.floorNumber ?? 0);
  });

  for (const floor of sorted) {
    if (floor.status === "CLOSED") continue;
    const layout = parseFloorLayout(floor.layout);
    if (!layout) continue;

    const bid = floor.buildingId ?? 0;
    const building = buildingsById.get(bid);
    const floorUnits = unitsByFloor.get(floor.id ?? -1) ?? [];
    const availability = buildAvailabilityForFloor(layout, floorUnits, unitTypesById);

    for (const block of layout.blocks) {
      const unitData = block.unit_data;
      if (!unitData) continue;
      const typeId = unitData.unitTypeId;
      if (typeId == null) continue;
      const typeRow = unitTypesById.get(typeId);
      if (!typeRow) continue;
      unitData.unitTypeName = typeRow.type ?? unitData.unitTypeName;
      unitData.unitTypeColor = typeRow.color ?? unitData.unitTypeColor;
    }

    const projectName = building?.projectName?.trim() || "";
    const buildingName = building?.name?.trim() || building?.code || floor.buildingCode || "Building";
    const subtitle = [projectName, buildingName].filter(Boolean).join(" · ");

    tabs.push({
      id: String(floor.id ?? `floor-${tabs.length}`),
      floorTitle: floor.displayName?.trim() || `Floor ${floor.floorNumber ?? ""}`.trim(),
      floorSubtitle: subtitle,
      projectName: projectName || undefined,
      buildingName: buildingName || undefined,
      buildingId: bid,
      projectId: building?.projectId,
      layout,
      availability,
    });
  }

  return tabs;
}

export function facilitiesForProject(
  facilities: PrtyFacilityDto[],
  projectId: number | undefined,
): PrtyFacilityDto[] {
  if (projectId == null) return facilities.filter((f) => f.status === "ACTIVE");
  return facilities.filter((f) => f.projectId === projectId && f.status === "ACTIVE");
}
