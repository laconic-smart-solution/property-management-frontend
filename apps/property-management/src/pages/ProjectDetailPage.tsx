import { Button, Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui";
import { Building2, Layers3, Plus, Shapes } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AppDialog,
  DialogActions,
} from "@property-management/components/AppDialog";
import { ConfirmAlertDialog } from "@property-management/components/ConfirmAlertDialog";
import {
  DataTable,
  type Column,
} from "@property-management/components/DataTable";
import { Field, TextField } from "@property-management/components/Field";
import { PageHeader } from "@property-management/components/PageHeader";
import { ServerPagedTable } from "@property-management/components/ServerPagedTable";
import { StatCard } from "@property-management/components/StatCard";
import { StatusBadge } from "@property-management/components/StatusBadge";
import { BuildingActionsMenu } from "@property-management/features/buildings/components/BuildingActionsMenu";
import { BuildingFormDialog } from "@property-management/features/buildings/components/BuildingFormDialog";
import { ProjectDetailSkeleton } from "@property-management/features/projects/components/ProjectDetailSkeleton";
import { ProjectFormDialog } from "@property-management/features/projects/components/ProjectFormDialog";
import { usePrtyProjectMetrics } from "@property-management/features/projects/hooks/use-prty-project-metrics";
import { parseRouteId } from "@property-management/lib/parse-route-id";
import {
  useDeletePrtyBuilding,
  usePrtyBuildingsPage,
} from "@property-management/shared/queries/prty-building.query";
import {
  useCreatePrtyFacility,
  useDeletePrtyFacility,
  usePrtyFacilities,
} from "@property-management/shared/queries/prty-facility.query";
import { usePrtyProject } from "@property-management/shared/queries/prty-project.query";
import type { PrtyBuildingDto } from "@property-management/shared/types/prty-api.types";
import type { PrtyFacilityDto } from "@property-management/shared/types/prty-api.types";
import type { FacilityTypeDto } from "@property-management/shared/types/prty-api.types";
import { FacilityType } from "@property-management/types/erd";

export function ProjectDetailPage() {
  const { projectId: projectIdParam = "" } = useParams();
  const projectId = parseRouteId(projectIdParam);

  const projectQuery = usePrtyProject(projectId);
  const facilitiesQuery = usePrtyFacilities();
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

  const createFacility = useCreatePrtyFacility();
  const deleteFacility = useDeletePrtyFacility();
  const deleteBuilding = useDeletePrtyBuilding();

  const projectBuildings = buildingsPageQuery.data?.data ?? [];

  const projectFacilities = useMemo(() => {
    if (projectIdNum == null) return [];
    return (facilitiesQuery.data ?? []).filter(
      (f) => f.projectId === projectIdNum,
    );
  }, [facilitiesQuery.data, projectIdNum]);

  const [projectModal, setProjectModal] = useState(false);
  const [buildingFormOpen, setBuildingFormOpen] = useState(false);
  const [buildingFormEditing, setBuildingFormEditing] =
    useState<PrtyBuildingDto | null>(null);
  const [buildingPendingDelete, setBuildingPendingDelete] =
    useState<PrtyBuildingDto | null>(null);
  const [facilityModal, setFacilityModal] = useState(false);
  const [facilityPendingDelete, setFacilityPendingDelete] =
    useState<PrtyFacilityDto | null>(null);

  const [fName, setFName] = useState("");
  const [fType, setFType] = useState<FacilityTypeDto>("GYM");

  if (projectId === undefined) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-8 text-center text-stone-600">
        Invalid project id.{" "}
        <Link
          to="/properties"
          className="font-medium text-primary hover:underline"
        >
          Back to properties
        </Link>
      </div>
    );
  }

  if (projectQuery.isPending) {
    return <ProjectDetailSkeleton />;
  }

  if (projectQuery.isError || !project || project.id == null) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-8 text-center text-stone-600">
        Project not found.{" "}
        <Link
          to="/properties"
          className="font-medium text-primary hover:underline"
        >
          Back to properties
        </Link>
      </div>
    );
  }

  const pr = project;
  const pid = pr.id!;

  function openAddBuilding() {
    setBuildingFormEditing(null);
    setBuildingFormOpen(true);
  }

  async function saveFacility() {
    if (!fName.trim()) return;
    await createFacility.mutateAsync({
      projectId: pid,
      name: fName.trim(),
      type: fType,
      reservable: true,
      status: "ACTIVE",
    });
    setFacilityModal(false);
    setFName("");
    setFType("GYM");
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
      sortValue: (r) => r.totalFloors ?? 0,
      cell: (r) => <span>{r.totalFloors}</span>,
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

  const facilityColumns: Column<PrtyFacilityDto>[] = [
    {
      id: "name",
      header: "Name",
      sortable: true,
      sortValue: (r) => r.name ?? "",
      cell: (r) => r.name,
    },
    {
      id: "type",
      header: "Type",
      sortable: true,
      sortValue: (r) => r.type ?? "",
      cell: (r) => <StatusBadge tone="neutral">{r.type}</StatusBadge>,
    },
    {
      id: "actions",
      header: "Actions",
      className: "w-40",
      cell: (r) => (
        <Button
          type="button"
          size="sm"
          variant="destructive"
          onClick={() => setFacilityPendingDelete(r)}
        >
          Delete
        </Button>
      ),
    },
  ];

  const cityCountry =
    pr.cityName ?? (pr.cityId != null ? `City #${pr.cityId}` : "—");

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Properties", to: "/properties" },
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
            <Button
              type="button"
              variant="outline"
              onClick={() => setProjectModal(true)}
            >
              Edit Project
            </Button>
            <Button type="button" onClick={openAddBuilding}>
              <Plus className="size-4" />
              Add Building
            </Button>
          </>
        }
      />

      <Tabs defaultValue="overview">
        <TabsList className="flex w-full justify-start h-auto gap-2 rounded-none border-0 border-b border-stone-200 bg-transparent p-0 pb-2">
          {[
            { id: "overview", label: "Overview" },
            { id: "buildings", label: "Buildings" },
            { id: "facilities", label: "Facilities" },
          ].map((t) => (
            <TabsTrigger
              key={t.id}
              value={t.id}
              // className="rounded-md px-3 py-1.5 text-sm font-medium text-stone-600 shadow-none ring-offset-white transition-colors hover:bg-stone-100 data-[state=active]:bg-stone-900 data-[state=active]:text-white data-[state=active]:shadow-none"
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

          <div>
            <h3 className="mb-3 text-sm font-semibold text-stone-900">
              Facilities
            </h3>
            <div className="flex flex-wrap gap-2">
              {projectFacilities.length === 0 ? (
                <p className="text-sm text-stone-500">No facilities yet.</p>
              ) : (
                projectFacilities.map((f) => (
                  <span
                    key={f.id}
                    className="rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-stone-700 shadow-sm"
                  >
                    {f.name} <span className="text-stone-400">({f.type})</span>
                  </span>
                ))
              )}
            </div>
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
              <p className="py-8 text-center text-sm text-stone-500">
                No buildings for this project yet.
              </p>
            }
          />
        </TabsContent>

        <TabsContent
          value="facilities"
          className="mt-6 space-y-4 focus-visible:ring-0"
        >
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => {
                setFName("");
                setFType("GYM");
                setFacilityModal(true);
              }}
            >
              <Plus className="size-4" />
              Add Facility
            </Button>
          </div>
          <DataTable
            columns={facilityColumns}
            rows={projectFacilities}
            getRowKey={(r) => String(r.id)}
            empty={
              <p className="py-8 text-center text-sm text-stone-500">
                No facilities yet.
              </p>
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

      <ConfirmAlertDialog
        open={facilityPendingDelete != null}
        onOpenChange={(o) => !o && setFacilityPendingDelete(null)}
        title="Delete facility?"
        description={
          facilityPendingDelete
            ? `Remove “${facilityPendingDelete.name ?? "this facility"}”?`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        pending={deleteFacility.isPending}
        onConfirm={async () => {
          const id = facilityPendingDelete?.id;
          if (id == null) return;
          await deleteFacility.mutateAsync(id);
        }}
      />

      <AppDialog
        open={facilityModal}
        onOpenChange={setFacilityModal}
        title="Add facility"
        footer={
          <DialogActions
            onCancel={() => setFacilityModal(false)}
            onSave={() => void saveFacility()}
            saveLabel="Add facility"
            saving={createFacility.isPending}
          />
        }
      >
        <div className="grid gap-4">
          <TextField label="Name" required value={fName} onChange={setFName} />
          <Field label="Type" required>
            <select
              className="h-9 w-full rounded-md border border-stone-200 bg-white px-3 text-sm shadow-sm"
              value={fType}
              onChange={(e) => setFType(e.target.value as FacilityTypeDto)}
            >
              {Object.values(FacilityType).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </AppDialog>
    </div>
  );
}
