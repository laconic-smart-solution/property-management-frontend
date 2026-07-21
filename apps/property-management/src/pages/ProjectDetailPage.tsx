import { readSessionFromCookies } from "@repo/auth-shared";
import { RequirePermission } from "@repo/admin-access";
import { DocumentManager } from "@repo/document-manager";
import { DocumentTypesManageDialog } from "@property-management/features/document-types/components/DocumentTypesManageDialog";
import {
  Button,
  EmptyState,
  ErrorState,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui";
import { Building2, Layers3, Pencil, Plus, Shapes, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmAlertDialog } from "@property-management/components/ConfirmAlertDialog";
import { type Column } from "@property-management/components/DataTable";
import { PageHeader } from "@property-management/components/PageHeader";
import { ServerPagedTable } from "@property-management/components/ServerPagedTable";
import { StatCard } from "@property-management/components/StatCard";
import { StatusBadge } from "@property-management/components/StatusBadge";
import { BuildingActionsMenu } from "@property-management/features/buildings/components/BuildingActionsMenu";
import { BuildingFormDialog } from "@property-management/features/buildings/components/BuildingFormDialog";
import { ProjectDetailSkeleton } from "@property-management/features/projects/components/ProjectDetailSkeleton";
import { ProjectFormDialog } from "@property-management/features/projects/components/ProjectFormDialog";
import { usePrtyProjectMetrics } from "@property-management/features/projects/hooks/use-prty-project-metrics";
import { getApiErrorMessage } from "@property-management/lib/get-api-error-message";
import { PRTY_PERM } from "@property-management/lib/prty-permission-codes";
import { parseRouteId } from "@property-management/lib/parse-route-id";
import {
  useDeletePrtyBuilding,
  usePrtyBuildingsPage,
} from "@property-management/shared/queries/prty-building.query";
import {
  useDeletePrtyProject,
  usePrtyProject,
} from "@property-management/shared/queries/prty-project.query";
import type { PrtyBuildingDto } from "@property-management/shared/types/prty-api.types";

export function ProjectDetailPage() {
  const navigate = useNavigate();
  const { projectId: projectIdParam = "" } = useParams();
  const projectId = parseRouteId(projectIdParam);

  const projectQuery = usePrtyProject(projectId);
  const { metrics, isLoading: metricsLoading } =
    usePrtyProjectMetrics(projectId);

  const [buildingPage, setBuildingPage] = useState(1);
  const [buildingPageSize, setBuildingPageSize] = useState(10);

  const project = projectQuery.data;
  const projectIdNum = project?.id ?? projectId;

  const buildingsPageQuery = usePrtyBuildingsPage(
    {
      pageNumber: buildingPage,
      pageSize: buildingPageSize,
      filter: projectIdNum != null ? { projectId: projectIdNum } : undefined,
    },
    { enabled: projectIdNum != null },
  );

  const deleteBuilding = useDeletePrtyBuilding();
  const deleteProject = useDeletePrtyProject();

  const projectBuildings = buildingsPageQuery.data?.data ?? [];

  const [projectModal, setProjectModal] = useState(false);
  const [buildingFormOpen, setBuildingFormOpen] = useState(false);
  const [buildingFormEditing, setBuildingFormEditing] =
    useState<PrtyBuildingDto | null>(null);
  const [buildingPendingDelete, setBuildingPendingDelete] =
    useState<PrtyBuildingDto | null>(null);
  const [projectPendingDelete, setProjectPendingDelete] = useState(false);

  if (projectId === undefined) {
    return (
      <ErrorState
        variant="muted"
        title="Invalid project id"
        description="Check the URL or return to the property list."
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

  if (projectQuery.isPending) {
    return <ProjectDetailSkeleton />;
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

  if (!project || project.id == null) {
    return (
      <ErrorState
        variant="muted"
        title="Project not found"
        description="It may have been removed or the link is outdated."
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
  const pid = pr.id!;
  const sessionUser = readSessionFromCookies()?.user;
  const documentUploadedBy = sessionUser?.name ?? sessionUser?.email ?? "";

  function openAddBuilding() {
    setBuildingFormEditing(null);
    setBuildingFormOpen(true);
  }

  const buildingColumns: Column<PrtyBuildingDto>[] = [
    {
      id: "code",
      header: "Code",
      sortable: true,
      sortValue: (r) => r.code ?? "",
      cell: (r) => <span className="font-mono text-sm">{r.code}</span>,
    },
    {
      id: "name",
      header: "Building",
      sortable: true,
      sortValue: (r) => r.name ?? "",
      cell: (r) => (
        <Link
          className="font-medium text-primary hover:underline"
          to={`/properties/${String(pid)}/buildings/${String(r.id)}`}
        >
          {r.name}
        </Link>
      ),
    },
    {
      id: "addr",
      header: "Address",
      sortable: true,
      sortValue: (r) => r.addressLine1 ?? "",
      cell: (r) => <span className="text-stone-600">{r.addressLine1}</span>,
    },
    {
      id: "floors",
      header: "Floors",
      sortable: true,
      sortValue: (r) => r.totalFloorCount ?? 0,
      cell: (r) => <span>{r.totalFloorCount ?? "—"}</span>,
    },
    {
      id: "area",
      header: "Area (sqm)",
      sortable: true,
      sortValue: (r) => r.totalAreaSqm ?? 0,
      cell: (r) => <span>{r.totalAreaSqm}</span>,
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
        <BuildingActionsMenu
          building={r}
          projectId={pid}
          onEdit={(b) => {
            setBuildingFormEditing(b);
            setBuildingFormOpen(true);
          }}
          onRequestDelete={setBuildingPendingDelete}
        />
      ),
    },
  ];

  const cityCountry =
    pr.cityName ?? (pr.cityId != null ? `City #${pr.cityId}` : "—");

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Properties", to: "/home?module=property-management" },
          { label: pr.name ?? "Project" },
        ]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {pr.name}
            <StatusBadge>{pr.status}</StatusBadge>
          </span>
        }
        actions={
          <>
            <RequirePermission code={PRTY_PERM.projectUpdate}>
              <Button
                type="button"
                variant="outline"
                onClick={() => setProjectModal(true)}
              >
                <Pencil className="size-4" />
                Edit Project
              </Button>
            </RequirePermission>
            <RequirePermission code={PRTY_PERM.projectDelete}>
              <Button
                type="button"
                variant="destructive"
                onClick={() => setProjectPendingDelete(true)}
              >
                <Trash2 className="size-4" />
                Delete Project
              </Button>
            </RequirePermission>
            <RequirePermission code={PRTY_PERM.buildingCreate}>
              <Button type="button" onClick={openAddBuilding}>
                <Plus className="size-4" />
                Add Building
              </Button>
            </RequirePermission>
          </>
        }
      />

      <Tabs defaultValue="overview">
        <TabsList className="inline-flex h-auto justify-start gap-1 rounded-lg border border-stone-200 bg-stone-50 p-1">
          {[
            { id: "overview", label: "Overview" },
            { id: "buildings", label: "Buildings" },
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
              Project info
            </h3>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">
                  Name
                </dt>
                <dd className="text-sm font-medium text-stone-900">
                  {pr.name}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">
                  City / Country
                </dt>
                <dd className="text-sm font-medium text-stone-900">
                  {cityCountry}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">
                  Timezone
                </dt>
                <dd className="text-sm font-medium text-stone-900">
                  {pr.timezone ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">
                  Status
                </dt>
                <dd>
                  <StatusBadge>{pr.status}</StatusBadge>
                </dd>
              </div>
            </dl>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Buildings"
              value={metricsLoading ? "…" : (metrics?.buildingCount ?? 0)}
              icon={Building2}
            />
            <StatCard
              label="Total Floors"
              value={metricsLoading ? "…" : (metrics?.floorCount ?? 0)}
              icon={Layers3}
            />
            <StatCard
              label="Total Units"
              value={metricsLoading ? "…" : (metrics?.unitCount ?? 0)}
              icon={Shapes}
            />
            <StatCard
              label="Available Units"
              value={metricsLoading ? "…" : (metrics?.availableUnits ?? 0)}
              icon={Shapes}
            />
          </div>

          <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
            <DocumentManager
              entityType="PROJECT"
              entityId={pid}
              title="Project documents"
              uploadedBy={documentUploadedBy}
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
          value="buildings"
          className="mt-6 space-y-4 focus-visible:ring-0"
        >
          <ServerPagedTable
            columns={buildingColumns}
            rows={projectBuildings}
            getRowKey={(r) => String(r.id)}
            onRowClick={(r) => {
              if (r.id == null) return;
              navigate(`/properties/${String(pid)}/buildings/${String(r.id)}`);
            }}
            getRowAriaLabel={(r) => `Open building ${r.name ?? r.code ?? String(r.id)}`}
            pageNumber={buildingPage}
            pageSize={buildingPageSize}
            totalPages={buildingsPageQuery.data?.totalPages ?? 1}
            totalCount={buildingsPageQuery.data?.totalCount ?? 0}
            onPageChange={setBuildingPage}
            onPageSizeChange={(size) => {
              setBuildingPageSize(size);
              setBuildingPage(1);
            }}
            isLoading={buildingsPageQuery.isFetching}
            empty={
              <EmptyState
                size="compact"
                icon={Building2}
                title="No buildings yet"
                description="Add a building to start organizing floors and units."
                className="py-10"
              />
            }
          />
        </TabsContent>
      </Tabs>

      <ProjectFormDialog
        open={projectModal}
        onOpenChange={setProjectModal}
        editing={pr}
      />

      <BuildingFormDialog
        open={buildingFormOpen}
        onOpenChange={(o) => {
          setBuildingFormOpen(o);
          if (!o) setBuildingFormEditing(null);
        }}
        projectId={pid}
        editing={buildingFormEditing}
      />

      <ConfirmAlertDialog
        open={projectPendingDelete}
        onOpenChange={setProjectPendingDelete}
        title="Delete project?"
        description={`Remove “${pr.name ?? "this project"}”? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        pending={deleteProject.isPending}
        onConfirm={async () => {
          await deleteProject.mutateAsync(pid);
          void navigate("/properties");
        }}
      />

      <ConfirmAlertDialog
        open={buildingPendingDelete != null}
        onOpenChange={(o) => !o && setBuildingPendingDelete(null)}
        title="Delete building?"
        description={
          buildingPendingDelete
            ? `This will remove “${buildingPendingDelete.name ?? buildingPendingDelete.code ?? "this building"}”. Floors and units may be affected.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        pending={deleteBuilding.isPending}
        onConfirm={async () => {
          const id = buildingPendingDelete?.id;
          if (id == null) return;
          await deleteBuilding.mutateAsync(id);
        }}
      />
    </div>
  );
}
