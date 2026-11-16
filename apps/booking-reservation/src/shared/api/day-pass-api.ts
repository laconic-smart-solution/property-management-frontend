import { lilyMainClient } from "./lily-main-client";
import type { DayPassPackageDto } from "@repo/property-management/src/shared/types/prty-api.types";

export const DEFAULT_DAY_PASS_PACKAGES: DayPassPackageDto[] = [
  {
    id: 1,
    packageName: "Standard Day Pass",
    startTime: "09:00",
    endTime: "18:00",
    price: 349.0,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 2,
    packageName: "Extended Day Pass",
    startTime: "09:00",
    endTime: "23:00",
    price: 460.0,
    isActive: true,
    sortOrder: 2,
  },
];

export async function fetchDayPassPackages(
  unitIdOrCode?: number | string | null
): Promise<DayPassPackageDto[]> {
  if (!unitIdOrCode) return DEFAULT_DAY_PASS_PACKAGES;
  try {
    let url = "/property/day-pass-packages";
    if (typeof unitIdOrCode === "number" && !Number.isNaN(unitIdOrCode)) {
      url = `/prty/units/${unitIdOrCode}/day-pass-packages`;
    } else if (typeof unitIdOrCode === "string" && unitIdOrCode.trim()) {
      url = `/prty/units/code/${encodeURIComponent(unitIdOrCode.trim())}/day-pass-packages`;
    }
    const res = await lilyMainClient.get<{ data?: DayPassPackageDto[] }>(url);
    if (res.data?.data && res.data.data.length > 0) {
      return res.data.data;
    }
    return DEFAULT_DAY_PASS_PACKAGES;
  } catch {
    return DEFAULT_DAY_PASS_PACKAGES;
  }
}
