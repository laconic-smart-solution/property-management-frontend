import { usePermissionAuthorization } from "@repo/admin-access";
import { readSessionFromCookies } from "@repo/auth-shared";
import { DocumentManager } from "@repo/document-manager";
import { DocumentTypesManageDialog } from "@property-management/features/document-types/components/DocumentTypesManageDialog";
import { UnitFormDialog } from "@property-management/features/units/components/UnitFormDialog";
import { UnitLocationFloorPlan } from "@property-management/features/floor-plan/components/UnitLocationFloorPlan";
import { Button, ErrorState, Skeleton } from "@repo/ui";
import { Building2, LayoutGrid, Pencil, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmAlertDialog } from "@property-management/components/ConfirmAlertDialog";
import { PageHeader } from "@property-management/components/PageHeader";
import { StatusBadge } from "@property-management/components/StatusBadge";
import { PRTY_PERM } from "@property-management/lib/prty-permission-codes";
import { getApiErrorMessage } from "@property-management/lib/get-api-error-message";
import { minuteToHourPriceWhole } from "@property-management/lib/pricing";
import { parseRouteId } from "@property-management/lib/parse-route-id";
import { usePrtyBuilding } from "@property-management/shared/queries/prty-building.query";
import { usePrtyFloor } from "@property-management/shared/queries/prty-floor.query";
import { usePrtyProject } from "@property-management/shared/queries/prty-project.query";
import {
  useDeletePrtyUnit,
  usePrtyUnit,
} from "@property-management/shared/queries/prty-unit.query";
import { usePrtyUnitTypes } from "@property-management/shared/queries/prty-unit-type.query";
import { UnitImageGallery } from "@property-management/features/units/components/UnitImageGallery";
import { useState } from "react";

function formatUnitUsageFlags(unit: {
  facility?: boolean;
  bookable?: boolean;
  rentable?: boolean;
  virtualOffice?: boolean;
}): string {
  if (unit.facility === true) return "Facility";
  const parts: string[] = [];
  if (unit.bookable === true) parts.push("Bookable");
  if (unit.rentable === true) parts.push("Rentable");
  if (unit.virtualOffice === true) parts.push("Virtual office");
  return parts.length > 0 ? parts.join(", ") : "—";
}

function virtualOfficeSlotSummary(unit: {
  virtualOfficeMaxSlots?: number | null;
  virtualOfficeOccupiedSlots?: number | null;
  virtualOfficeAvailableSlots?: number | null;
}): { max: number; occupied: number; available: number } | null {
  const max = unit.virtualOfficeMaxSlots;
  if (max == null || max < 1) return null;
  const occupied = unit.virtualOfficeOccupiedSlots ?? 0;
  const available =
    unit.virtualOfficeAvailableSlots != null
      ? unit.virtualOfficeAvailableSlots
      : Math.max(0, max - occupied);
  return { max, occupied, available };
}

/**
 * Reads block ids from the unit's stored `layout` JSON — used to highlight legacy
 * units on the floor plan when the floor's blocks don't carry the unit id link yet.
 */
function extractUnitBlockIds(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as { blocks?: Array<{ block_id?: unknown }> };
    if (!Array.isArray(parsed.blocks)) return [];
    return parsed.blocks
      .map((b) => (typeof b.block_id === "string" ? b.block_id : null))
      .filter((id): id is string => id != null && id.trim() !== "");
  } catch {
    return [];
  }
}

export function UnitDetailPage() {
  const navigate = useNavigate();
  const {
    projectId: projectIdParam = "",
    buildingId: buildingIdParam = "",
    floorId: floorIdParam = "",
    unitId: unitIdParam = "",
  } = useParams();

  const projectId = parseRouteId(projectIdParam);
  const buildingId = parseRouteId(buildingIdParam);
  const floorId = parseRouteId(floorIdParam);
  const unitId = parseRouteId(unitIdParam);

  const projectQuery = usePrtyProject(projectId);
  const buildingQuery = usePrtyBuilding(buildingId);
  const floorQuery = usePrtyFloor(floorId);
  const unitQuery = usePrtyUnit(unitId);
  const unitTypesQuery = usePrtyUnitTypes();
  const deleteUnit = useDeletePrtyUnit();
  const { hasPermission } = usePermissionAuthorization();
  const [unitToDelete, setUnitToDelete] = useState(false);
  const [unitFormOpen, setUnitFormOpen] = useState(false);

  if (projectId == null || buildingId == null || floorId == null || unitId == null) {
    return (
      <ErrorState
        variant="muted"
        title="Invalid link"
        description="The URL is missing a project, building, floor, or unit id."
      >
        <Link
          to="/properties"
          className="text-sm font-medium text-primary hover:underline"
        >
          Back to properties
        </Link>
      </ErrorState>
    );
  }

  const loading =
    projectQuery.isPending ||
    buildingQuery.isPending ||
    floorQuery.isPending ||
    unitQuery.isPending;

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  if (projectQuery.isError) {
    return (
      <ErrorState
        title="Could not load project"
        description={getApiErrorMessage(projectQuery.error)}
        onRetry={() => void projectQuery.refetch()}
      />
    );
  }
  if (buildingQuery.isError) {
    return (
      <ErrorState
        title="Could not load building"
        description={getApiErrorMessage(buildingQuery.error)}
        onRetry={() => void buildingQuery.refetch()}
      />
    );
  }
  if (floorQuery.isError) {
    return (
      <ErrorState
        title="Could not load floor"
        description={getApiErrorMessage(floorQuery.error)}
        onRetry={() => void floorQuery.refetch()}
      />
    );
  }
  if (unitQuery.isError) {
    return (
      <ErrorState
        title="Could not load unit"
        description={getApiErrorMessage(unitQuery.error)}
        onRetry={() => void unitQuery.refetch()}
      />
    );
  }

  const pr = projectQuery.data;
  const bd = buildingQuery.data;
  const fl = floorQuery.data;
  const unit = unitQuery.data;

  if (
    !pr ||
    !bd ||
    !fl ||
    !unit ||
    pr.id == null ||
    bd.id == null ||
    fl.id == null ||
    unit.id == null ||
    bd.projectId !== pr.id ||
    fl.buildingId !== bd.id ||
    unit.floorId !== fl.id
  ) {
    return (
      <ErrorState
        variant="muted"
        title="Unit not found"
        description="It may have been removed or the link is wrong."
      >
        <Link
          to="/properties"
          className="text-sm font-medium text-primary hover:underline"
        >
          Back to properties
        </Link>
      </ErrorState>
    );
  }

  const unitTypeLabel =
    unit.unitTypeId != null
      ? (unitTypesQuery.data?.find((t) => t.id === unit.unitTypeId)?.type ??
        `Type #${unit.unitTypeId}`)
      : ((unit.type ?? "").replaceAll("_", " ") || "—");

  const sessionUser = readSessionFromCookies()?.user;
  const documentUploadedBy = sessionUser?.name ?? sessionUser?.email ?? "";
  const uid = unit.id!;
  const isVirtualOffice = unit.virtualOffice === true;
  const virtualSlots = isVirtualOffice ? virtualOfficeSlotSummary(unit) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Properties", to: "/home?module=property-management" },
          { label: pr.name ?? "Project", to: `/properties/${String(pr.id)}` },
          {
            label: bd.name ?? "Building",
            to: `/properties/${String(pr.id)}/buildings/${String(bd.id)}`,
          },
          {
            label: fl.displayName ?? "Floor",
            to: `/properties/${String(pr.id)}/buildings/${String(bd.id)}/floors/${String(fl.id)}`,
          },
          { label: unit.name ?? unit.code ?? "Unit" },
        ]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {unit.name ?? unit.code}
            <StatusBadge>{unit.status}</StatusBadge>
            {isVirtualOffice ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
                <Building2 className="size-3.5 shrink-0" aria-hidden />
                Virtual office
              </span>
            ) : null}
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {hasPermission(PRTY_PERM.unitUpdate) ? (
              <Button type="button" variant="outline" onClick={() => setUnitFormOpen(true)}>
                <Pencil className="size-4" />
                Edit unit
              </Button>
            ) : null}
            <Button
              type="button"
              variant="destructive"
              onClick={() => setUnitToDelete(true)}
            >
              <Trash2 className="size-4" />
              Delete Unit
            </Button>
          </div>
        }
      />

      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-stone-900">Unit info</h3>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-stone-500">Code</dt>
            <dd className="font-mono text-sm font-medium text-stone-900">{unit.code}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-stone-500">Type</dt>
            <dd className="text-sm font-medium text-stone-900">{unitTypeLabel}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-stone-500">Capacity</dt>
            <dd className="text-sm font-medium text-stone-900">{unit.capacity}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-stone-500">Area</dt>
            <dd className="text-sm font-medium text-stone-900">{unit.totalAreaSqm} sqm</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-stone-500">Price per hour</dt>
            <dd className="text-sm font-medium text-stone-900">
              {unit.bookable === true ? minuteToHourPriceWhole(unit.pricePerMinute) : "—"}
            </dd>
          </div>
          {unit.bookable === true ? (
            <>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">Promo price per hour</dt>
                <dd className="text-sm font-medium text-stone-900">
                  {unit.promoPrice != null && unit.promoPrice > 0
                    ? minuteToHourPriceWhole(unit.promoPrice)
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">Available from</dt>
                <dd className="text-sm font-medium text-stone-900">
                  {unit.availableFromTime ? unit.availableFromTime.slice(0, 5) : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">Available to</dt>
                <dd className="text-sm font-medium text-stone-900">
                  {unit.availableToTime ? unit.availableToTime.slice(0, 5) : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">
                  Minimum reservation time
                </dt>
                <dd className="text-sm font-medium text-stone-900">
                  {unit.minimumReservationTimeHours != null
                    ? `${unit.minimumReservationTimeHours} hour(s)`
                    : "—"}
                </dd>
              </div>
            </>
          ) : null}
          <div>
            <dt className="text-xs uppercase tracking-wide text-stone-500">Usage</dt>
            <dd className="text-sm font-medium text-stone-900">{formatUnitUsageFlags(unit)}</dd>
          </div>
          {isVirtualOffice ? (
            <div className="sm:col-span-2">
              <dt className="text-xs uppercase tracking-wide text-stone-500">Virtual office</dt>
              <dd className="text-sm font-medium text-stone-900">
                Yes
                {virtualSlots
                  ? ` · ${virtualSlots.available} of ${virtualSlots.max} addresses available`
                  : unit.virtualOfficeMaxSlots != null
                    ? ` · max ${unit.virtualOfficeMaxSlots} addresses`
                    : " · maximum slots not configured"}
              </dd>
            </div>
          ) : null}
        </dl>
      </div>

      {isVirtualOffice ? (
        <div className="overflow-hidden rounded-lg border border-sky-200/80 bg-white shadow-sm">
          <div className="border-b border-sky-100 bg-sky-50/80 px-5 py-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-sky-950">
              <Building2 className="size-4 text-sky-700" aria-hidden />
              Virtual office capacity
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-sky-900/80">
              Multiple customers can hold or rent virtual addresses on this unit at the same time.
              Each active holding deposit or rental contract uses one slot.
            </p>
          </div>
          <div className="p-5">
            {virtualSlots ? (
              <>
                <dl className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-stone-500">Maximum</dt>
                    <dd className="mt-0.5 text-2xl font-semibold tabular-nums text-stone-900">
                      {virtualSlots.max}
                    </dd>
                    <dd className="text-xs text-stone-500">virtual addresses</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-stone-500">In use</dt>
                    <dd className="mt-0.5 text-2xl font-semibold tabular-nums text-stone-900">
                      {virtualSlots.occupied}
                    </dd>
                    <dd className="text-xs text-stone-500">holds + active contracts</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-stone-500">Available</dt>
                    <dd
                      className={`mt-0.5 text-2xl font-semibold tabular-nums ${
                        virtualSlots.available > 0 ? "text-teal-700" : "text-red-600"
                      }`}
                    >
                      {virtualSlots.available}
                    </dd>
                    <dd className="text-xs text-stone-500">open for new customers</dd>
                  </div>
                </dl>
                <div className="mt-5">
                  <div className="mb-1.5 flex justify-between text-xs text-stone-600">
                    <span>Utilization</span>
                    <span className="font-medium tabular-nums">
                      {virtualSlots.occupied} / {virtualSlots.max}
                    </span>
                  </div>
                  <div
                    className="h-2.5 overflow-hidden rounded-full bg-stone-100"
                    role="progressbar"
                    aria-valuenow={virtualSlots.occupied}
                    aria-valuemin={0}
                    aria-valuemax={virtualSlots.max}
                    aria-label={`${virtualSlots.occupied} of ${virtualSlots.max} virtual office slots in use`}
                  >
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all"
                      style={{
                        width: `${Math.min(100, (virtualSlots.occupied / virtualSlots.max) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-amber-800">
                Virtual office is enabled but no maximum slot limit is set. Edit the unit and enter
                the maximum number of virtual addresses.
              </p>
            )}
          </div>
        </div>
      ) : null}

      {unit.rentable === true ? (
        <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-stone-900">Rental pricing</h3>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">
                Price per month (THB)
              </dt>
              <dd className="text-sm font-medium text-stone-900">
                {unit.pricePerMonth != null && unit.pricePerMonth > 0
                  ? unit.pricePerMonth.toLocaleString()
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">
                Price per year (THB)
              </dt>
              <dd className="text-sm font-medium text-stone-900">
                {unit.pricePerYear != null && unit.pricePerYear > 0
                  ? unit.pricePerYear.toLocaleString()
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">
                Price per day (THB)
              </dt>
              <dd className="text-sm font-medium text-stone-900">
                {unit.pricePerDay != null && unit.pricePerDay > 0
                  ? unit.pricePerDay.toLocaleString()
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">
                Holding deposit price per day (THB)
              </dt>
              <dd className="text-sm font-medium text-stone-900">
                {unit.depositPricePerDay != null && unit.depositPricePerDay > 0
                  ? unit.depositPricePerDay.toLocaleString()
                  : "—"}
              </dd>
            </div>
          </dl>
        </div>
      ) : null}

      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <LayoutGrid className="size-4 text-[#B07D2E]" aria-hidden />
            <h3 className="text-sm font-semibold text-stone-900">Location on floor plan</h3>
          </div>
          <p
            className="hidden text-[11px] text-stone-400 sm:block"
            title="Scroll to zoom, drag to pan. Press F to focus this unit."
          >
            Scroll to zoom · drag to pan · press F to focus
          </p>
        </div>
        <UnitLocationFloorPlan
          floorLayoutJson={fl.layout}
          highlightUnitId={unit.id ?? null}
          highlightBlockIds={extractUnitBlockIds(unit.layout)}
          loading={floorQuery.isPending}
          height={420}
        />
      </div>

      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <UnitImageGallery unitId={unit.id} uploadedBy={documentUploadedBy} />
      </div>

      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <DocumentManager
          entityType="UNIT"
          entityId={uid}
          title="Unit documents"
          uploadedBy={documentUploadedBy}
          paginationPageParam="unitDocPage"
          paginationPageSizeParam="unitDocPageSize"
          documentTypeManageDialog={({ open, onOpenChange }) => (
            <DocumentTypesManageDialog
              open={open}
              onOpenChange={onOpenChange}
            />
          )}
        />
      </div>

      <UnitFormDialog
        open={unitFormOpen}
        onOpenChange={setUnitFormOpen}
        floorId={fl.id}
        editing={unitFormOpen ? unit : null}
      />

      <ConfirmAlertDialog
        open={unitToDelete}
        onOpenChange={setUnitToDelete}
        title="Delete unit?"
        description={`Remove “${unit.name ?? unit.code ?? "this unit"}”?`}
        confirmLabel="Delete"
        destructive
        pending={deleteUnit.isPending}
        onConfirm={async () => {
          await deleteUnit.mutateAsync(uid);
          void navigate(
            `/properties/${String(pr.id)}/buildings/${String(bd.id)}/floors/${String(fl.id)}`,
          );
        }}
      />
    </div>
  );
}

