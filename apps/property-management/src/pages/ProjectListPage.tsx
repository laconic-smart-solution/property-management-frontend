import {
  Button,
  EmptyState,
  ErrorState,
  Input,
} from "@repo/ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui";
import { usePermissionAuthorization } from "@repo/admin-access";
import { useDebounce, usePagination, useUrlQueryParam } from "@repo/hooks";
import {
  Building2,
  Globe,
  ListTree,
  LayoutGrid,
  MoreHorizontal,
  Pencil,
  Plus,
  Sparkles,
  Table2,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ConfirmAlertDialog } from "@property-management/components/ConfirmAlertDialog";
import {
  FilterBar,
  type FilterChip,
} from "@property-management/components/FilterBar";
import { PageHeader } from "@property-management/components/PageHeader";
import { PaginationBar } from "@property-management/components/PaginationBar";
import {
  ServerPagedTable,
  type Column,
} from "@property-management/components/ServerPagedTable";
import { StatusBadge, formatStatusLabel } from "@property-management/components/StatusBadge";
import { CitiesManageDialog } from "@property-management/features/cities/components/CitiesManageDialog";
import { CityCreateDialog } from "@property-management/features/cities/components/CityCreateDialog";
import { CountriesManageDialog } from "@property-management/features/countries/components/CountriesManageDialog";
import { CountryCreateDialog } from "@property-management/features/countries/components/CountryCreateDialog";
import { RequirePermission } from "@repo/admin-access";
import { ProjectFormDialog } from "@property-management/features/projects/components/ProjectFormDialog";
import { ProjectListSkeleton } from "@property-management/features/projects/components/ProjectListSkeleton";
import { usePrtyProjectsAggregates } from "@property-management/features/projects/hooks/use-prty-projects-aggregates";
import { getApiErrorMessage } from "@property-management/lib/get-api-error-message";
import { PRTY_PERM } from "@property-management/lib/prty-permission-codes";
import { usePrtyCities } from "@property-management/shared/queries/prty-geo.query";
import {
  useDeletePrtyProject,
  usePrtyProjectsPage,
} from "@property-management/shared/queries/prty-project.query";
import type {
  PrtyProjectDto,
  PrtyProjectFilter,
  ProjectStatusDto,
} from "@property-management/shared/types/prty-api.types";

type ViewMode = "table" | "card";

const STATUSES: ProjectStatusDto[] = ["ACTIVE", "MAINTENANCE", "CLOSED"];

const NAME_PARAM = "name";
const STATUS_PARAM = "status";
const CITY_ID_PARAM = "cityId";

function cityLabel(
  project: PrtyProjectDto,
  cityById: Map<number, string>,
): string {
  if (project.cityName) return project.cityName;
  if (project.cityId != null) {
    return cityById.get(project.cityId) ?? `City #${project.cityId}`;
  }
  return "—";
}

export function ProjectListPage() {
  const navigate = useNavigate();
  const { hasPermission, hasSomePermission } = usePermissionAuthorization();
  const canCountryMenu = hasSomePermission([
    PRTY_PERM.geoCountryCreate,
    PRTY_PERM.geoCountryList,
  ]);

  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
    maxPageSize: 500,
  });

  const [nameFilter, setNameFilter] = useUrlQueryParam(NAME_PARAM, "");
  const debouncedNameFilter = useDebounce(nameFilter, 500);
  const [statusFilter, setStatusFilter] = useUrlQueryParam(STATUS_PARAM, "");
  const [cityIdFilter, setCityIdFilter] = useUrlQueryParam(CITY_ID_PARAM, "");

  const citiesQuery = usePrtyCities();
  const deleteProject = useDeletePrtyProject();

  const filter = useMemo((): PrtyProjectFilter | undefined => {
    const f: PrtyProjectFilter = {};
    const n = debouncedNameFilter.trim();
    if (n) f.name = n;
    if (statusFilter && STATUSES.includes(statusFilter as ProjectStatusDto)) {
      f.status = statusFilter as ProjectStatusDto;
    }
    const cid = cityIdFilter.trim()
      ? Number.parseInt(cityIdFilter, 10)
      : Number.NaN;
    if (Number.isFinite(cid)) f.cityId = cid;
    return Object.keys(f).length > 0 ? f : undefined;
  }, [debouncedNameFilter, statusFilter, cityIdFilter]);

  const pageRequest = useMemo(
    () => ({
      pageNumber: page,
      pageSize,
      filter,
    }),
    [page, pageSize, filter],
  );

  const projectsPageQuery = usePrtyProjectsPage(pageRequest);

  const rows = useMemo(
    () => (projectsPageQuery.data?.data ?? []).filter((p) => p.id != null),
    [projectsPageQuery.data?.data],
  );

  const { map: aggregates, isLoading: aggregatesLoading } =
    usePrtyProjectsAggregates(rows);

  const cityById = useMemo(() => {
    const m = new Map<number, string>();
    for (const c of citiesQuery.data ?? []) {
      if (c.id != null) {
        m.set(
          c.id,
          [c.name, c.countryName].filter(Boolean).join(", ") || `City ${c.id}`,
        );
      }
    }
    return m;
  }, [citiesQuery.data]);

  const [view, setView] = useState<ViewMode>("table");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PrtyProjectDto | null>(null);
  const [projectPendingDelete, setProjectPendingDelete] =
    useState<PrtyProjectDto | null>(null);
  const [cityCreateOpen, setCityCreateOpen] = useState(false);
  const [cityManageOpen, setCityManageOpen] = useState(false);
  const [countryCreateOpen, setCountryCreateOpen] = useState(false);
  const [countryManageOpen, setCountryManageOpen] = useState(false);

  const chips = useMemo((): FilterChip[] => {
    const out: FilterChip[] = [];
    if (nameFilter.trim()) {
      out.push({
        id: "search",
        label: `Name: ${nameFilter.trim()}`,
        onRemove: () => setNameFilter(""),
      });
    }
    if (statusFilter) {
      out.push({
        id: "status",
        label: `Status: ${formatStatusLabel(statusFilter)}`,
        onRemove: () => setStatusFilter(""),
      });
    }
    if (cityIdFilter.trim()) {
      const id = Number.parseInt(cityIdFilter, 10);
      out.push({
        id: "city",
        label: `City: ${cityById.get(id) ?? cityIdFilter}`,
        onRemove: () => setCityIdFilter(""),
      });
    }
    return out;
  }, [
    cityById,
    cityIdFilter,
    nameFilter,
    setCityIdFilter,
    setNameFilter,
    setStatusFilter,
    statusFilter,
  ]);

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(p: PrtyProjectDto) {
    setEditing(p);
    setModalOpen(true);
  }

  const totalPages = projectsPageQuery.data?.totalPages ?? 1;
  const totalCount = projectsPageQuery.data?.totalCount ?? 0;

  const initialListLoading =
    projectsPageQuery.isPending && projectsPageQuery.data === undefined;
  const showSkeleton =
    initialListLoading || (rows.length > 0 && aggregatesLoading);

  const columns: Column<PrtyProjectDto>[] = [
    {
      id: "name",
      header: "Project Name",
      sortable: true,
      sortValue: (r) => r.name ?? "",
      cell: (r) => (
        <Link
          to={`/properties/${String(r.id)}`}
          className="font-medium text-primary hover:underline"
        >
          {r.name}
        </Link>
      ),
    },
    {
      id: "city",
      header: "City",
      sortable: true,
      sortValue: (r) => cityLabel(r, cityById),
      cell: (r) => (
        <span className="text-stone-600">{cityLabel(r, cityById)}</span>
      ),
    },
    {
      id: "buildings",
      header: "Buildings",
      sortable: true,
      sortValue: (r) =>
        r.id != null ? (aggregates.get(r.id)?.buildingCount ?? 0) : 0,
      cell: (r) => (
        <span>
          {r.id != null ? (aggregates.get(r.id)?.buildingCount ?? 0) : 0}
        </span>
      ),
    },
    {
      id: "units",
      header: "Total Units",
      sortable: true,
      sortValue: (r) =>
        r.id != null ? (aggregates.get(r.id)?.unitCount ?? 0) : 0,
      cell: (r) => (
        <span>{r.id != null ? (aggregates.get(r.id)?.unitCount ?? 0) : 0}</span>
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
      cell: (r) => {
        const showEdit = hasPermission(PRTY_PERM.projectUpdate);
        const showDelete = hasPermission(PRTY_PERM.projectDelete);
        if (!showEdit && !showDelete) return null;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Project actions"
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              {showEdit ? (
                <DropdownMenuItem onClick={() => openEdit(r)}>
                  <Pencil className="size-4" />
                  Edit
                </DropdownMenuItem>
              ) : null}
              {showEdit && showDelete ? <DropdownMenuSeparator /> : null}
              {showDelete ? (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => setProjectPendingDelete(r)}
                >
                  <Trash2 className="size-4" />
                  Delete
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  function onCitySelectValue(v: string) {
    if (v === "__add__") {
      setCityCreateOpen(true);
      return;
    }
    if (v === "__manage__") {
      setCityManageOpen(true);
      return;
    }
    if (v === "__all__") setCityIdFilter("");
    else setCityIdFilter(v);
  }

  const citySelectValue =
    cityIdFilter.trim() === "" ? "__all__" : cityIdFilter.trim();

  if (projectsPageQuery.isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[{ label: "Properties", to: "/home?module=property-management" }]}
          title="Properties"
        />
        <ErrorState
          title="Could not load projects"
          description={getApiErrorMessage(projectsPageQuery.error)}
          onRetry={() => void projectsPageQuery.refetch()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Properties", to: "/home?module=property-management" }]}
        title="Properties"
        actions={
          <>
            <RequirePermission code={PRTY_PERM.viewHierarchy}>
              <Button type="button" variant="outline" asChild>
                <Link to="/properties/overall">
                  <ListTree className="size-4" />
                  Overall navigator
                </Link>
              </Button>
            </RequirePermission>
            <RequirePermission code={PRTY_PERM.projectCreate}>
              <Button type="button" variant="outline" asChild>
                <Link to="/properties/create-with-ai">
                  <Sparkles className="size-4" />
                  Create property with AI
                </Link>
              </Button>
              <Button type="button" onClick={openCreate}>
                <Plus className="size-4" />
                Add Project
              </Button>
            </RequirePermission>
          </>
        }
      />

      <FilterBar
        chips={chips}
        left={
          <>
            <Input
              className="max-w-xs"
              placeholder="Search by project name…"
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
            />
            <Select
              value={statusFilter === "" ? "__all__" : statusFilter}
              onValueChange={(v) => setStatusFilter(v === "__all__" ? "" : v)}
            >
              <SelectTrigger className="h-9 w-[min(100%,11rem)] min-w-[9rem]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All statuses</SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {formatStatusLabel(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={citySelectValue} onValueChange={onCitySelectValue}>
              <SelectTrigger className="h-9 w-[min(100%,14rem)] min-w-[10rem]">
                <SelectValue placeholder="City" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All cities</SelectItem>
                {(citiesQuery.data ?? [])
                  .filter((c) => c.id != null)
                  .map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {[c.name, c.countryName].filter(Boolean).join(", ") ||
                        `City ${c.id}`}
                    </SelectItem>
                  ))}
                {hasPermission(PRTY_PERM.geoCityCreate) ? (
                  <SelectItem value="__add__" className="text-primary font-medium">
                    + Add new city
                  </SelectItem>
                ) : null}
                {hasPermission(PRTY_PERM.geoCityList) ? (
                  <SelectItem value="__manage__" className="text-stone-600">
                    Manage cities…
                  </SelectItem>
                ) : null}
              </SelectContent>
            </Select>
            {canCountryMenu ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="outline" className="h-9 gap-1.5">
                    <Globe className="size-4" aria-hidden />
                    Countries
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <RequirePermission code={PRTY_PERM.geoCountryCreate}>
                    <DropdownMenuItem
                      className="font-medium text-primary"
                      onSelect={() => setCountryCreateOpen(true)}
                    >
                      + Add new country
                    </DropdownMenuItem>
                  </RequirePermission>
                  <RequirePermission code={PRTY_PERM.geoCountryList}>
                    <DropdownMenuItem onSelect={() => setCountryManageOpen(true)}>
                      Manage countries…
                    </DropdownMenuItem>
                  </RequirePermission>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </>
        }
        right={
          <div className="inline-flex rounded-md border border-stone-200 bg-white p-0.5 shadow-sm">
            <button
              type="button"
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                view === "table"
                  ? "bg-primary text-white"
                  : "text-stone-600 hover:bg-stone-50"
              }`}
              onClick={() => setView("table")}
            >
              <Table2 className="size-4" />
              Table
            </button>
            <button
              type="button"
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                view === "card"
                  ? "bg-primary text-white"
                  : "text-stone-600 hover:bg-stone-50"
              }`}
              onClick={() => setView("card")}
            >
              <LayoutGrid className="size-4" />
              Cards
            </button>
          </div>
        }
      />

      {showSkeleton ? (
        <ProjectListSkeleton view={view} />
      ) : view === "table" ? (
        <ServerPagedTable
          columns={columns}
          rows={rows}
          getRowKey={(r) => String(r.id)}
          onRowClick={(r) => {
            if (r.id == null) return;
            navigate(`/properties/${String(r.id)}`);
          }}
          getRowAriaLabel={(r) => `Open project ${r.name ?? String(r.id)}`}
          pageNumber={page}
          pageSize={pageSize}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
          }}
          isLoading={projectsPageQuery.isFetching}
          empty={
            <div className="space-y-4">
              <EmptyState
                icon={Building2}
                title="No projects match"
                description="Try another page, search, or filters—or create a project."
              />
              {/* <div className="flex justify-center">
                <Button type="button" onClick={openCreate}>
                  <Plus className="size-4" />
                  Add your first project
                </Button>
              </div> */}
            </div>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
            {rows.length === 0 ? (
              <div className="space-y-4 p-4">
                <EmptyState
                  icon={Building2}
                  title="No projects match"
                  description="Try adjusting filters or search."
                />
                <div className="flex justify-center">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setNameFilter("");
                      setStatusFilter("");
                      setCityIdFilter("");
                    }}
                  >
                    Clear filters
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
                {rows.map((p) => (
                  <Link
                    key={p.id}
                    to={`/properties/${String(p.id)}`}
                    className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-stone-900">{p.name}</p>
                        <p className="mt-1 text-sm text-stone-500">
                          {cityLabel(p, cityById)}
                        </p>
                      </div>
                      <StatusBadge>{p.status}</StatusBadge>
                    </div>
                    <div className="mt-4 flex items-center gap-4 text-sm text-stone-600">
                      <span>
                        {p.id != null
                          ? (aggregates.get(p.id)?.buildingCount ?? 0)
                          : 0}{" "}
                        buildings
                      </span>
                      <span>
                        {p.id != null
                          ? (aggregates.get(p.id)?.unitCount ?? 0)
                          : 0}{" "}
                        units
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            {rows.length > 0 ? (
              <PaginationBar
                pageNumber={page}
                pageSize={pageSize}
                totalPages={totalPages}
                totalCount={totalCount}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                isLoading={projectsPageQuery.isFetching}
              />
            ) : null}
          </div>
        </div>
      )}

      <ProjectFormDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        editing={editing}
      />

      <ConfirmAlertDialog
        open={projectPendingDelete != null}
        onOpenChange={(o) => !o && setProjectPendingDelete(null)}
        title="Delete project?"
        description={
          projectPendingDelete
            ? `Remove “${projectPendingDelete.name ?? projectPendingDelete.id}”? This cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        pending={deleteProject.isPending}
        onConfirm={async () => {
          const id = projectPendingDelete?.id;
          if (id == null) return;
          await deleteProject.mutateAsync(id);
        }}
      />

      <CityCreateDialog
        open={cityCreateOpen}
        onOpenChange={setCityCreateOpen}
        onCreated={(id) => setCityIdFilter(String(id))}
      />

      <CitiesManageDialog
        open={cityManageOpen}
        onOpenChange={setCityManageOpen}
      />

      <CountryCreateDialog
        open={countryCreateOpen}
        onOpenChange={setCountryCreateOpen}
      />

      <CountriesManageDialog
        open={countryManageOpen}
        onOpenChange={setCountryManageOpen}
      />
    </div>
  );
}
