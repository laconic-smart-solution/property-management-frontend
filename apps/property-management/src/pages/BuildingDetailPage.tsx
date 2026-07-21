import { readSessionFromCookies } from "@repo/auth-shared";
import { RequirePermission } from "@repo/admin-access";
import { DocumentManager } from "@repo/document-manager";
import { DocumentTypesManageDialog } from "@property-management/features/document-types/components/DocumentTypesManageDialog";
import {
  Button,
  EmptyState,
  ErrorState,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui";
import { Layers3, Pencil, Plus, Shapes, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmAlertDialog } from "@property-management/components/ConfirmAlertDialog";
import { type Column } from "@property-management/components/DataTable";
import { PageHeader } from "@property-management/components/PageHeader";
import { ServerPagedTable } from "@property-management/components/ServerPagedTable";
import { StatCard } from "@property-management/components/StatCard";
import { StatusBadge } from "@property-management/components/StatusBadge";
import { BuildingFormDialog } from "@property-management/features/buildings/components/BuildingFormDialog";
import { floorNeedsStarterLayout } from "@property-management/features/floor-plan/apply-starter-floor-layout";
import { useGenerateBuildingStarterFloorLayouts } from "@property-management/features/floor-plan/hooks/use-generate-starter-floor-layout";
import { FloorActionsMenu } from "@property-management/features/floors/components/FloorActionsMenu";
import { FloorFormDialog } from "@property-management/features/floors/components/FloorFormDialog";
import { getApiErrorMessage } from "@property-management/lib/get-api-error-message";
import { PRTY_PERM } from "@property-management/lib/prty-permission-codes";
import { parseRouteId } from "@property-management/lib/parse-route-id";
import {
  useDeletePrtyBuilding,
  usePrtyBuilding,
} from "@property-management/shared/queries/prty-building.query";
import {
  useDeletePrtyFloor,
  usePrtyFloors,
  usePrtyFloorsPage,
} from "@property-management/shared/queries/prty-floor.query";
import { usePrtyProject } from "@property-management/shared/queries/prty-project.query";
import { usePrtyUnits } from "@property-management/shared/queries/prty-unit.query";
import { usePrtyUnitTypes } from "@property-management/shared/queries/prty-unit-type.query";
import type { PrtyFloorDto } from "@property-management/shared/types/prty-api.types";

export function BuildingDetailPage() {
  const navigate = useNavigate();
  const { projectId: projectIdParam = "", buildingId: buildingIdParam = "" } =
    useParams();
  const projectId = parseRouteId(projectIdParam);
  const buildingId = parseRouteId(buildingIdParam);

  const [floorPage, setFloorPage] = useState(1);
  const [floorPageSize, setFloorPageSize] = useState(10);
  const [buildingFormOpen, setBuildingFormOpen] = useState(false);
  const [floorFormOpen, setFloorFormOpen] = useState(false);
  const [floorFormEditing, setFloorFormEditing] = useState<PrtyFloorDto | null>(
    null,
  );
  const [floorToDelete, setFloorToDelete] = useState<PrtyFloorDto | null>(null);
  const [buildingToDelete, setBuildingToDelete] = useState(false);

  const projectQuery = usePrtyProject(projectId);
  const buildingQuery = usePrtyBuilding(buildingId);
  const floorsQuery = usePrtyFloors();
  const floorsPageQuery = usePrtyFloorsPage(
    {
      pageNumber: floorPage,
      pageSize: floorPageSize,
      filter: buildingId != null ? { buildingId } : undefined,
    },
    { enabled: buildingId != null },
  );
  const unitsQuery = usePrtyUnits();
  const unitTypesQ = usePrtyUnitTypes();
  const generateBuildingLayouts = useGenerateBuildingStarterFloorLayouts();

  const deleteBuilding = useDeletePrtyBuilding();
  const deleteFloor = useDeletePrtyFloor();

  const floors = useMemo(() => {
    if (buildingId == null) return [];
    return (floorsQuery.data ?? []).filter((f) => f.buildingId === buildingId);
  }, [floorsQuery.data, buildingId]);

  const pagedFloors = floorsPageQuery.data?.data ?? [];

  const floorsNeedingLayout = useMemo(() => {
    const allUnits = unitsQuery.data ?? [];
    return floors.filter(
      (f) => floorNeedsStarterLayout(f) && allUnits.some((u) => u.floorId === f.id),
    );
  }, [floors, unitsQuery.data]);

  const stats = useMemo(() => {
    const fIds = new Set(
      floors.map((f) => f.id).filter((id): id is number => id != null),
    );
    const us =
      unitsQuery.data?.filter(
        (u) => u.floorId != null && fIds.has(u.floorId),
      ) ?? [];
    const avail = us.filter((u) => u.status === "AVAILABLE").length;
    const occupied = us.filter((u) => u.status === "OCCUPIED").length;
    const occ = us.length === 0 ? 0 : Math.round((occupied / us.length) * 100);
    return { totalUnits: us.length, available: avail, occ };
  }, [floors, unitsQuery.data]);

  const project = projectQuery.data;
  const building = buildingQuery.data;

  const loading =
    projectId == null ||
    buildingId == null ||
    projectQuery.isPending ||
    buildingQuery.isPending;

  if (projectId == null || buildingId == null) {
    return (
      <ErrorState
        variant="muted"
        title="Invalid link"
        description="The URL is missing a project or building id."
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

  if (buildingQuery.isError) {
    return (
      <ErrorState
        title="Could not load building"
        description={getApiErrorMessage(buildingQuery.error)}
        onRetry={() => void buildingQuery.refetch()}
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

  if (
    !project ||
    !building ||
    project.id == null ||
    building.id == null ||
    building.projectId !== project.id
  ) {
    return (
      <ErrorState
        variant="muted"
        title="Building not found"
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

  const pr = project;
  const bd = building;
  const pid = pr.id!;
  const bid = bd.id!;
  const sessionUser = readSessionFromCookies()?.user;
  const documentUploadedBy = sessionUser?.name ?? sessionUser?.email ?? "";

  const floorColumns: Column<PrtyFloorDto>[] = [
    {
      id: "floor",
      header: "Floor",
      sortable: true,
      sortValue: (r) => r.displayName ?? "",
      cell: (r) => (
        <Link
          className="font-medium text-primary hover:underline"
          to={`/properties/${String(pid)}/buildings/${String(bid)}/floors/${String(r.id)}`}
        >
          {r.displayName}
        </Link>
      ),
    },
    {
      id: "num",
      header: "Floor Number",
      sortable: true,
      sortValue: (r) => r.floorNumber ?? 0,
      cell: (r) => r.floorNumber,
    },
    {
      id: "area",
      header: "Area (sqm)",
      sortable: true,
      sortValue: (r) => r.totalAreaSqm ?? 0,
      cell: (r) => r.totalAreaSqm,
    },
    {
      id: "size",
      header: "Plan (m)",
      sortable: true,
      sortValue: (r) => (r.width ?? 0) * (r.length ?? 0),
      cell: (r) => (
        <span className="text-stone-600">
          {r.width ?? "—"} × {r.length ?? "—"}
        </span>
      ),
    },
    {
      id: "units",
      header: "Units",
      sortable: true,
      sortValue: (r) => {
        if (r.id == null || !unitsQuery.data) return 0;
        return unitsQuery.data.filter((u) => u.floorId === r.id).length;
      },
      cell: (r) => (
        <span>
          {r.id != null && unitsQuery.data
            ? unitsQuery.data.filter((u) => u.floorId === r.id).length
            : 0}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status ?? "",
      cell: (r) => <StatusBadge>{r.status}</StatusBadge>,
    },
    {
      id: "actions",
      header: "Actions",
      className: "w-14 text-right",
      cell: (r) => (
        <FloorActionsMenu
          floor={r}
          projectId={pid}
          buildingId={bid}
          onEdit={(f) => {
            setFloorFormEditing(f);
            setFloorFormOpen(true);
          }}
          onRequestDelete={setFloorToDelete}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Properties", to: "/home?module=property-management" },
          { label: pr.name ?? "Project", to: `/properties/${String(pid)}` },
          { label: bd.name ?? "Building" },
        ]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {bd.name}{" "}
            <span className="font-mono text-base text-stone-500">
              ({bd.code})
            </span>
            <StatusBadge>{bd.status}</StatusBadge>
          </span>
        }
        actions={
          <>
            <RequirePermission code={PRTY_PERM.buildingUpdate}>
              <Button type="button" variant="outline" onClick={() => setBuildingFormOpen(true)}>
                <Pencil className="size-4" />
                Edit Building
              </Button>
            </RequirePermission>
            <RequirePermission code={PRTY_PERM.buildingDelete}>
              <Button
                type="button"
                variant="destructive"
                onClick={() => setBuildingToDelete(true)}
              >
                <Trash2 className="size-4" />
                Delete Building
              </Button>
            </RequirePermission>
          </>
        }
      />

      <Tabs defaultValue="overview">
        <TabsList className="inline-flex h-auto justify-start gap-1 rounded-lg border border-stone-200 bg-stone-50 p-1">
          {[
            { id: "overview", label: "Overview" },
            { id: "floors", label: "Floors" },
          ].map((t) => (
            <TabsTrigger
              key={t.id}
              value={t.id}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-stone-700 transition-colors hover:bg-white/80 hover:text-stone-900 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
            >
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent
          value="overview"
          className="mt-6 space-y-6 focus-visible:ring-0"
        >
          <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-stone-900">
              Building info
            </h3>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">
                  Code
                </dt>
                <dd className="font-mono text-sm font-medium text-stone-900">
                  {bd.code}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">
                  Name
                </dt>
                <dd className="text-sm font-medium text-stone-900">
                  {bd.name}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-stone-500">
                  Address
                </dt>
                <dd className="text-sm text-stone-800">
                  {bd.addressLine1}
                  {bd.addressLine2 ? (
                    <>
                      <br />
                      {bd.addressLine2}
                    </>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">
                  Floors (count)
                </dt>
                <dd className="text-sm font-medium text-stone-900">
                  {bd.totalFloorCount ?? floors.length}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">
                  Total area (sqm)
                </dt>
                <dd className="text-sm font-medium text-stone-900">
                  {bd.totalAreaSqm}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">
                  Status
                </dt>
                <dd>
                  <StatusBadge>{bd.status}</StatusBadge>
                </dd>
              </div>
            </dl>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total floors"
              value={bd.totalFloorCount ?? floors.length}
              icon={Layers3}
            />
            <StatCard
              label="Total Units"
              value={stats.totalUnits}
              icon={Shapes}
            />
            <StatCard
              label="Available Units"
              value={stats.available}
              icon={Shapes}
            />
            <StatCard
              label="Occupancy rate %"
              value={`${stats.occ}%`}
              icon={Shapes}
            />
          </div>

          <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
            <DocumentManager
              entityType="BUILDING"
              entityId={bid}
              title="Building documents"
              uploadedBy={documentUploadedBy}
              paginationPageParam="buildingDocPage"
              paginationPageSizeParam="buildingDocPageSize"
              documentTypeManageDialog={({ open, onOpenChange }) => (
                <DocumentTypesManageDialog
                  open={open}
                  onOpenChange={onOpenChange}
                />
              )}
            />
          </div>
        </TabsContent>

        <TabsContent
          value="floors"
          className="mt-6 space-y-4 focus-visible:ring-0"
        >
          <div className="flex flex-wrap items-center justify-end gap-2">
            {floorsNeedingLayout.length > 0 ? (
              <RequirePermission code={PRTY_PERM.floorUpdate}>
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    generateBuildingLayouts.isPending ||
                    unitTypesQ.isPending ||
                    unitsQuery.isPending
                  }
                  onClick={() => {
                    void generateBuildingLayouts.mutateAsync({
                      floors,
                      units: unitsQuery.data ?? [],
                      unitTypes: unitTypesQ.data ?? [],
                      options: { seed: `building-${bid}-${Date.now()}` },
                    });
                  }}
                >
                  <Sparkles className="size-4" />
                  {generateBuildingLayouts.isPending
                    ? "Generating…"
                    : `Generate floor plans (${floorsNeedingLayout.length})`}
                </Button>
              </RequirePermission>
            ) : null}
            <RequirePermission code={PRTY_PERM.floorCreate}>
              <Button
                type="button"
                onClick={() => {
                  setFloorFormEditing(null);
                  setFloorFormOpen(true);
                }}
              >
                <Plus className="size-4" />
                Add Floor
              </Button>
            </RequirePermission>
          </div>
          <ServerPagedTable
            columns={floorColumns}
            rows={pagedFloors}
            getRowKey={(r) => String(r.id)}
            onRowClick={(r) => {
              if (r.id == null) return;
              navigate(
                `/properties/${String(pid)}/buildings/${String(bid)}/floors/${String(r.id)}`,
              );
            }}
            getRowAriaLabel={(r) => `Open floor ${r.displayName ?? String(r.id)}`}
            pageNumber={floorPage}
            pageSize={floorPageSize}
            totalPages={floorsPageQuery.data?.totalPages ?? 1}
            totalCount={floorsPageQuery.data?.totalCount ?? 0}
            onPageChange={setFloorPage}
            onPageSizeChange={(size) => {
              setFloorPageSize(size);
              setFloorPage(1);
            }}
            isLoading={floorsPageQuery.isFetching}
            empty={
              <EmptyState
                size="compact"
                icon={Layers3}
                title="No floors yet"
                description="Add a floor to organize units on this building."
                className="py-10"
              />
            }
          />
        </TabsContent>
      </Tabs>

      <BuildingFormDialog
        open={buildingFormOpen}
        onOpenChange={(o) => {
          setBuildingFormOpen(o);
        }}
        projectId={pid}
        editing={bd}
      />

      <FloorFormDialog
        open={floorFormOpen}
        onOpenChange={(o) => {
          setFloorFormOpen(o);
          if (!o) setFloorFormEditing(null);
        }}
        buildingId={bid}
        editing={floorFormEditing}
      />

      <ConfirmAlertDialog
        open={floorToDelete != null}
        onOpenChange={(o) => !o && setFloorToDelete(null)}
        title="Delete floor?"
        description={
          floorToDelete
            ? `Remove “${floorToDelete.displayName ?? "this floor"}”? Units on this floor may need to be removed first.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        pending={deleteFloor.isPending}
        onConfirm={async () => {
          const id = floorToDelete?.id;
          if (id == null) return;
          await deleteFloor.mutateAsync(id);
        }}
      />

      <ConfirmAlertDialog
        open={buildingToDelete}
        onOpenChange={setBuildingToDelete}
        title="Delete building?"
        description={`Remove “${bd.name ?? bd.code ?? "this building"}”? This may fail if floors or units still exist.`}
        confirmLabel="Delete"
        destructive
        pending={deleteBuilding.isPending}
        onConfirm={async () => {
          await deleteBuilding.mutateAsync(bid);
          void navigate(`/properties/${String(pid)}`);
        }}
      />
    </div>
  );
}
