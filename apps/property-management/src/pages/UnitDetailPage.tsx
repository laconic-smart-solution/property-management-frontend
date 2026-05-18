import { usePermissionAuthorization } from "@repo/admin-access";
import { readSessionFromCookies } from "@repo/auth-shared";
import { DocumentManager } from "@repo/document-manager";
import { DocumentTypesManageDialog } from "@property-management/features/document-types/components/DocumentTypesManageDialog";
import { UnitFormDialog } from "@property-management/features/units/components/UnitFormDialog";
import { Button, ErrorState, Skeleton } from "@repo/ui";
import { Pencil, Trash2 } from "lucide-react";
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

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Properties", to: "/properties" },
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
              {minuteToHourPriceWhole(unit.pricePerMinute)}
            </dd>
          </div>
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
        </dl>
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

