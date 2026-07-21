import { readSessionFromCookies } from "@repo/auth-shared";
import { DocumentManager } from "@repo/document-manager";
import { DocumentTypesManageDialog } from "@property-management/features/document-types/components/DocumentTypesManageDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Button,
  EmptyState,
  ErrorState,
  Label,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  showToast,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui";
import { FloorPlanTab } from "@property-management/features/floor-plan/components/FloorPlanTab";
import { LayoutGrid, Package, Pencil, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AppDrawer, DrawerFooterActions } from "@property-management/components/AppDrawer";
import { ConfirmAlertDialog } from "@property-management/components/ConfirmAlertDialog";
import { type Column } from "@property-management/components/DataTable";
import { FilterBar } from "@property-management/components/FilterBar";
import { PageHeader } from "@property-management/components/PageHeader";
import { ServerPagedTable } from "@property-management/components/ServerPagedTable";
import { StatusBadge } from "@property-management/components/StatusBadge";
import { UnitActionsMenu } from "@property-management/features/units/components/UnitActionsMenu";
import { FloorFormDialog } from "@property-management/features/floors/components/FloorFormDialog";
import { UnitFormDialog } from "@property-management/features/units/components/UnitFormDialog";
import { getApiErrorMessage } from "@property-management/lib/get-api-error-message";
import { parseRouteId } from "@property-management/lib/parse-route-id";
import { minuteToHourPriceWhole } from "@property-management/lib/pricing";
import { usePrtyBuilding } from "@property-management/shared/queries/prty-building.query";
import {
  useDeletePrtyFloor,
  usePrtyFloor,
} from "@property-management/shared/queries/prty-floor.query";
import { usePrtyProject } from "@property-management/shared/queries/prty-project.query";
import {
  useDeletePrtyUnit,
  usePrtyUnits,
  usePrtyUnitsPage,
  useUpdatePrtyUnit,
} from "@property-management/shared/queries/prty-unit.query";
import { usePrtyUnitTypes } from "@property-management/shared/queries/prty-unit-type.query";
import type {
  PrtyUnitDto,
  PrtyUnitPageRequest,
  PrtyUnitUpdateRequest,
  UnitStatusDto,
} from "@property-management/shared/types/prty-api.types";
import { UnitStatus } from "@property-management/types/erd";

function typeBadgeClass(t: string) {
  const map: Record<string, string> = {
    HOT_DESK: "bg-indigo-50 text-indigo-900",
    DEDICATED_DESK: "bg-teal-50 text-teal-900",
    MEETING_ROOM: "bg-[#FDF6EB] text-[#8B6520]",
    PRIVATE_OFFICE: "bg-fuchsia-50 text-fuchsia-900",
    EVENT_SPACE: "bg-orange-50 text-orange-900",
    PHONE_BOOTH: "bg-stone-100 text-stone-700",
  };
  return map[t] ?? "bg-stone-100 text-stone-700";
}

function unitToUpdateBody(u: PrtyUnitDto): PrtyUnitUpdateRequest {
  const unitTypeId = u.unitTypeId;
  if (unitTypeId == null || unitTypeId <= 0) {
    throw new Error("Unit is missing a unit type id.");
  }
  return {
    floorId: u.floorId!,
    unitTypeId,
    code: u.code ?? "",
    name: u.name ?? "",
    layout: u.layout,
    capacity: u.capacity,
    totalAreaSqm: u.totalAreaSqm,
    pricePerMinute: u.pricePerMinute,
    promoPrice: u.promoPrice ?? null,
    minimumReservationTimeHours: u.minimumReservationTimeHours,
    availableFromTime: u.availableFromTime,
    availableToTime: u.availableToTime,
    reservable: false,
    bookable: u.bookable ?? false,
    rentable: u.rentable ?? false,
    virtualOffice: u.virtualOffice ?? false,
    virtualOfficeMaxSlots: u.virtualOfficeMaxSlots ?? null,
    needApproval: true,
    facility: u.facility ?? false,
    status: (u.status ?? "AVAILABLE") as UnitStatusDto,
  };
}

export function FloorDetailPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const floorTab =
    searchParams.get("tab") === "floor-plan" ? "floor-plan" : "units";
  const {
    projectId: projectIdParam = "",
    buildingId: buildingIdParam = "",
    floorId: floorIdParam = "",
  } = useParams();

  const projectId = parseRouteId(projectIdParam);
  const buildingId = parseRouteId(buildingIdParam);
  const floorId = parseRouteId(floorIdParam);

  const [unitPage, setUnitPage] = useState(1);
  const [unitPageSize, setUnitPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | UnitStatus>("ALL");

  const [drawerUnitId, setDrawerUnitId] = useState<number | null>(null);
  const [floorFormOpen, setFloorFormOpen] = useState(false);
  const [unitFormOpen, setUnitFormOpen] = useState(false);
  const [unitFormEditing, setUnitFormEditing] = useState<PrtyUnitDto | null>(null);
  const [unitToDelete, setUnitToDelete] = useState<PrtyUnitDto | null>(null);
  const [statusModalUnit, setStatusModalUnit] = useState<PrtyUnitDto | null>(null);
  const [statusModalValue, setStatusModalValue] = useState<UnitStatusDto>("AVAILABLE");
  const [floorToDelete, setFloorToDelete] = useState(false);

  const projectQuery = usePrtyProject(projectId);
  const buildingQuery = usePrtyBuilding(buildingId);
  const floorQuery = usePrtyFloor(floorId);
  const unitsQuery = usePrtyUnits();
  const unitTypesQuery = usePrtyUnitTypes();

  const unitTypeById = useMemo(() => {
    const m = new Map<number, { label: string; color?: string }>();
    for (const t of unitTypesQuery.data ?? []) {
      if (t.id != null) {
        m.set(t.id, { label: t.type ?? `Type #${t.id}`, color: t.color });
      }
    }
    return m;
  }, [unitTypesQuery.data]);

  const unitPageRequest = useMemo((): PrtyUnitPageRequest => {
    const filter: NonNullable<PrtyUnitPageRequest["filter"]> = {
      floorId: floorId ?? -1,
    };
    const q = search.trim();
    if (q) filter.keyword = q;
    if (typeFilter !== "ALL") {
      const id = Number(typeFilter);
      if (Number.isFinite(id)) filter.unitTypeId = id;
    }
    if (statusFilter !== "ALL") filter.status = statusFilter as UnitStatusDto;
    return {
      pageNumber: unitPage,
      pageSize: unitPageSize,
      filter,
    };
  }, [floorId, unitPage, unitPageSize, search, typeFilter, statusFilter]);

  const unitsPageQuery = usePrtyUnitsPage(unitPageRequest, {
    enabled: floorId != null,
  });

  const updateUnit = useUpdatePrtyUnit();
  const deleteFloor = useDeletePrtyFloor();
  const deleteUnit = useDeletePrtyUnit();

  const floorUnits = useMemo(() => {
    if (floorId == null) return [];
    return unitsQuery.data?.filter((u) => u.floorId === floorId) ?? [];
  }, [floorId, unitsQuery.data]);

  const pagedUnits = unitsPageQuery.data?.data ?? [];

  const drawerUnit =
    drawerUnitId != null
      ? pagedUnits.find((u) => u.id === drawerUnitId) ??
        floorUnits.find((u) => u.id === drawerUnitId)
      : undefined;

  const summary = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of floorUnits) {
      const label =
        u.unitTypeId != null
          ? (unitTypeById.get(u.unitTypeId)?.label ?? `Type #${u.unitTypeId}`)
          : (u.type ?? "Unknown").replaceAll("_", " ");
      m.set(label, (m.get(label) ?? 0) + 1);
    }
    return m;
  }, [floorUnits, unitTypeById]);

  const project = projectQuery.data;
  const building = buildingQuery.data;
  const floor = floorQuery.data;

  const loading =
    projectId == null ||
    buildingId == null ||
    floorId == null ||
    projectQuery.isPending ||
    buildingQuery.isPending ||
    floorQuery.isPending;

  if (projectId == null || buildingId == null || floorId == null) {
    return (
      <ErrorState
        variant="muted"
        title="Invalid link"
        description="The URL is missing a project, building, or floor id."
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
        <Skeleton className="h-32 w-full rounded-lg" />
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

  if (floorQuery.isError) {
    return (
      <ErrorState
        title="Could not load floor"
        description={getApiErrorMessage(floorQuery.error)}
        onRetry={() => void floorQuery.refetch()}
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
    !floor ||
    project.id == null ||
    building.id == null ||
    floor.id == null ||
    floor.buildingId !== building.id ||
    building.projectId !== project.id
  ) {
    return (
      <ErrorState
        variant="muted"
        title="Floor not found"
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
  const fl = floor;
  const pid = pr.id!;
  const bid = bd.id!;
  const fid = fl.id!;
  const sessionUser = readSessionFromCookies()?.user;
  const documentUploadedBy = sessionUser?.name ?? sessionUser?.email ?? "";

  function openEditUnit(u: PrtyUnitDto) {
    setUnitFormEditing(u);
    setUnitFormOpen(true);
  }

  async function saveUnitStatus(unit: PrtyUnitDto, nextStatus: UnitStatusDto) {
    if (unit.id == null || nextStatus === unit.status) return;
    let body: PrtyUnitUpdateRequest;
    try {
      body = unitToUpdateBody(unit);
    } catch {
      showToast.error({
        title: "Cannot update unit",
        description: "This unit has no unit type. Edit it and assign a type first.",
      });
      return;
    }
    await updateUnit.mutateAsync({
      id: unit.id,
      body: { ...body, status: nextStatus },
    });
  }

  function openStatusModal(unit: PrtyUnitDto) {
    setStatusModalUnit(unit);
    setStatusModalValue((unit.status ?? "AVAILABLE") as UnitStatusDto);
  }

  const columns: Column<PrtyUnitDto>[] = [
    {
      id: "code",
      header: "Code",
      sortable: true,
      sortValue: (r) => r.code ?? "",
      cell: (r) => (
        <Link
          className="font-mono text-sm text-primary hover:underline"
          to={`/properties/${String(pid)}/buildings/${String(bid)}/floors/${String(fid)}/units/${String(r.id)}`}
        >
          {r.code}
        </Link>
      ),
    },
    {
      id: "name",
      header: "Name",
      sortable: true,
      sortValue: (r) => r.name ?? "",
      cell: (r) => (
        <Link
          className="text-left font-medium text-stone-900 hover:text-primary hover:underline"
          to={`/properties/${String(pid)}/buildings/${String(bid)}/floors/${String(fid)}/units/${String(r.id)}`}
        >
          {r.name}
        </Link>
      ),
    },
    {
      id: "type",
      header: "Type",
      sortable: true,
      sortValue: (r) =>
        r.unitTypeId != null
          ? (unitTypeById.get(r.unitTypeId)?.label ?? String(r.unitTypeId))
          : (r.type ?? ""),
      cell: (r) => {
        const label =
          r.unitTypeId != null
            ? (unitTypeById.get(r.unitTypeId)?.label ?? `Type #${r.unitTypeId}`)
            : (r.type ?? "").replaceAll("_", " ") || "—";
        const cls = r.type ? typeBadgeClass(r.type) : "bg-stone-100 text-stone-800";
        return (
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}
          >
            {label}
          </span>
        );
      },
    },
    {
      id: "cap",
      header: "Capacity",
      sortable: true,
      sortValue: (r) => r.capacity ?? 0,
      cell: (r) => r.capacity,
    },
    {
      id: "area",
      header: "Area (sqm)",
      sortable: true,
      sortValue: (r) => r.totalAreaSqm ?? 0,
      cell: (r) => r.totalAreaSqm,
    },
    {
      id: "pricePerMinute",
      header: "Price/hour",
      sortable: true,
      sortValue: (r) => r.pricePerMinute ?? 0,
      cell: (r) => minuteToHourPriceWhole(r.pricePerMinute),
    },
    {
      id: "promoPrice",
      header: "Promo/hour",
      sortable: true,
      sortValue: (r) => r.promoPrice ?? 0,
      cell: (r) =>
        r.promoPrice != null && r.promoPrice > 0
          ? minuteToHourPriceWhole(r.promoPrice)
          : "—",
    },
    {
      id: "booking",
      header: "Booking",
      sortable: true,
      sortValue: (r) =>
        (r.rentable === true ? 2 : 0) + (r.bookable === true ? 1 : 0),
      cell: (r) => {
        if (r.facility === true) return "Facility";
        const parts: string[] = [];
        if (r.bookable === true) parts.push("Bookable");
        if (r.rentable === true) parts.push("Rentable");
        return parts.length > 0 ? parts.join(", ") : "—";
      },
    },
    {
      id: "facility",
      header: "Facility",
      sortable: true,
      sortValue: (r) => (r.facility ? 1 : 0),
      cell: (r) => (r.facility ? "Yes" : "No"),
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
        <UnitActionsMenu
          unit={r}
          toUnitDetail={
            r.id != null
              ? `/properties/${String(pid)}/buildings/${String(bid)}/floors/${String(fid)}/units/${String(r.id)}`
              : undefined
          }
          onEdit={openEditUnit}
          onRequestDelete={setUnitToDelete}
          onChangeStatus={openStatusModal}
        />
      ),
    },
  ];

  function resetFilters() {
    setUnitPage(1);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Properties", to: "/home?module=property-management" },
          { label: pr.name ?? "Project", to: `/properties/${String(pid)}` },
          {
            label: bd.name ?? "Building",
            to: `/properties/${String(pid)}/buildings/${String(bid)}`,
          },
          { label: fl.displayName ?? "Floor" },
        ]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {fl.displayName}
            <StatusBadge>{fl.status}</StatusBadge>
          </span>
        }
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => setFloorFormOpen(true)}>
              <Pencil className="size-4" />
              Edit Floor
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => setFloorToDelete(true)}
            >
              <Trash2 className="size-4" />
              Delete Floor
            </Button>
          </>
        }
      />

      <Tabs
        value={floorTab}
        onValueChange={(next) => {
          setSearchParams(
            (prev) => {
              const p = new URLSearchParams(prev);
              if (next === "units") p.delete("tab");
              else p.set("tab", next);
              return p;
            },
            { replace: true },
          );
        }}
      >
        <TabsList className="inline-flex h-auto justify-start gap-1 rounded-lg border border-stone-200 bg-stone-50 p-1">
          {[
            { id: "units", label: "Units" },
            { id: "floor-plan", label: "Floor plan" },
          ].map((t) => (
            <TabsTrigger
              key={t.id}
              value={t.id}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-stone-700 transition-colors hover:bg-white/80 hover:text-stone-900 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
            >
              {t.id === "floor-plan" ? (
                <span className="inline-flex items-center gap-1.5">
                  <LayoutGrid className="size-4" />
                  {t.label}
                </span>
              ) : (
                t.label
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent
          value="units"
          className="mt-6 space-y-6 focus-visible:ring-0"
        >
          <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap gap-4 text-sm text-stone-600">
              <span>
                <span className="text-stone-400">Floor #</span>{" "}
                <span className="font-medium text-stone-900">
                  {fl.floorNumber}
                </span>
              </span>
              <span>
                <span className="text-stone-400">Area</span>{" "}
                <span className="font-medium text-stone-900">
                  {fl.totalAreaSqm} sqm
                </span>
              </span>
              <span>
                <span className="text-stone-400">Plan size (m)</span>{" "}
                <span className="font-medium text-stone-900">
                  {fl.width ?? "—"} × {fl.length ?? "—"}
                </span>
              </span>
              <span>
                <span className="text-stone-400">Status</span>{" "}
                <StatusBadge>{fl.status}</StatusBadge>
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
              {Array.from(summary.entries()).map(([label, n]) => (
                <span
                  key={label}
                  className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-700"
                >
                  {label}: {n}
                </span>
              ))}
            </div>
          </div>

          <FilterBar
        left={
          <>
            <input
              className="border-input h-9 max-w-xs rounded-md border bg-transparent px-3 text-sm shadow-xs"
              placeholder="Search units…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetFilters();
              }}
            />
            <Select
              value={typeFilter}
              onValueChange={(v) => {
                setTypeFilter(v);
                resetFilters();
              }}
            >
              <SelectTrigger className="h-9 w-[min(100%,11rem)] min-w-[8rem]">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All types</SelectItem>
                {(unitTypesQuery.data ?? [])
                  .filter((t) => t.id != null)
                  .map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.type ?? `Type #${t.id}`}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v as typeof statusFilter);
                resetFilters();
              }}
            >
              <SelectTrigger className="h-9 w-[min(100%,11rem)] min-w-[8rem]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                {Object.values(UnitStatus).map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      <ServerPagedTable
        columns={columns}
        rows={pagedUnits}
        getRowKey={(r) => String(r.id)}
        onRowClick={(r) => {
          if (r.id == null) return;
          navigate(
            `/properties/${String(pid)}/buildings/${String(bid)}/floors/${String(fid)}/units/${String(r.id)}`,
          );
        }}
        getRowAriaLabel={(r) => `Open unit ${r.name ?? r.code ?? String(r.id)}`}
        pageNumber={unitPage}
        pageSize={unitPageSize}
        totalPages={unitsPageQuery.data?.totalPages ?? 1}
        totalCount={unitsPageQuery.data?.totalCount ?? 0}
        onPageChange={setUnitPage}
        onPageSizeChange={(size) => {
          setUnitPageSize(size);
          setUnitPage(1);
        }}
        isLoading={unitsPageQuery.isFetching}
        empty={
          <EmptyState
            size="compact"
            icon={Package}
            title="No units on this floor"
            description="Add units from the Floor plan tab: draw shapes, enter details, and save."
            className="py-10"
          />
        }
      />

      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <DocumentManager
          entityType="FLOOR"
          entityId={fid}
          title="Floor documents"
          uploadedBy={documentUploadedBy}
          paginationPageParam="floorDocPage"
          paginationPageSizeParam="floorDocPageSize"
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
          value="floor-plan"
          className="mt-6 focus-visible:ring-0"
        >
          <FloorPlanTab floor={fl} buildingId={bid} units={floorUnits} />
        </TabsContent>

      </Tabs>

      <AppDrawer
        open={Boolean(drawerUnit)}
        onOpenChange={(o) => !o && setDrawerUnitId(null)}
        title={
          drawerUnit ? (
            <span className="flex flex-col gap-1">
              <span>{drawerUnit.name}</span>
              <span className="font-mono text-sm font-normal text-stone-500">
                {drawerUnit.code}
              </span>
            </span>
          ) : (
            ""
          )
        }
        description={
          drawerUnit ? <StatusBadge>{drawerUnit.status}</StatusBadge> : undefined
        }
        footer={
          drawerUnit ? (
            <DrawerFooterActions
              onClose={() => setDrawerUnitId(null)}
              primaryLabel="Edit Unit"
              onPrimary={() => {
                openEditUnit(drawerUnit);
                setDrawerUnitId(null);
              }}
            />
          ) : null
        }
      >
        {drawerUnit ? (
          <div className="space-y-6">
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                Details
              </h4>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Type</dt>
                  <dd className="font-medium text-stone-900">
                    {drawerUnit.unitTypeId != null
                      ? (unitTypeById.get(drawerUnit.unitTypeId)?.label ??
                        `Type #${drawerUnit.unitTypeId}`)
                      : (drawerUnit.type ?? "").replaceAll("_", " ") || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Capacity</dt>
                  <dd className="font-medium text-stone-900">
                    {drawerUnit.capacity}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Area</dt>
                  <dd className="font-medium text-stone-900">
                    {drawerUnit.totalAreaSqm} sqm
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Price per hour</dt>
                  <dd className="font-medium text-stone-900">
                    {minuteToHourPriceWhole(drawerUnit.pricePerMinute)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Promo per hour</dt>
                  <dd className="font-medium text-stone-900">
                    {drawerUnit.promoPrice != null && drawerUnit.promoPrice > 0
                      ? minuteToHourPriceWhole(drawerUnit.promoPrice)
                      : "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Floor</dt>
                  <dd>
                    <Link
                      className="font-medium text-primary hover:underline"
                      to={`/properties/${String(pid)}/buildings/${String(bid)}/floors/${String(fid)}`}
                      onClick={() => setDrawerUnitId(null)}
                    >
                      {fl.displayName}
                    </Link>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Building</dt>
                  <dd>
                    <Link
                      className="font-medium text-primary hover:underline"
                      to={`/properties/${String(pid)}/buildings/${String(bid)}`}
                      onClick={() => setDrawerUnitId(null)}
                    >
                      {bd.name}
                    </Link>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Project</dt>
                  <dd>
                    <Link
                      className="font-medium text-primary hover:underline"
                      to={`/properties/${String(pid)}`}
                      onClick={() => setDrawerUnitId(null)}
                    >
                      {pr.name}
                    </Link>
                  </dd>
                </div>
              </dl>
            </section>
            <section>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                Flags
              </h4>
              <div className="mt-3 flex flex-wrap gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    drawerUnit.rentable === true || drawerUnit.bookable === true
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-stone-100 text-stone-600"
                  }`}
                >
                  Booking:{" "}
                  {drawerUnit.facility === true
                    ? "Facility"
                    : [
                        drawerUnit.bookable === true ? "Bookable" : null,
                        drawerUnit.rentable === true ? "Rentable" : null,
                      ]
                        .filter(Boolean)
                        .join(", ") || "—"}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    drawerUnit.facility === true
                      ? "bg-sky-50 text-sky-800"
                      : "bg-stone-100 text-stone-600"
                  }`}
                >
                  Facility area:{" "}
                  {drawerUnit.facility === true ? "Yes" : "No"}
                </span>
              </div>
            </section>
            <div className="flex flex-wrap gap-2">
              <Select
                value={drawerUnit.status}
                onValueChange={(next) => {
                  const v = next as UnitStatusDto;
                  if (drawerUnit.id == null) return;
                  void updateUnit.mutateAsync({
                    id: drawerUnit.id,
                    body: { ...unitToUpdateBody(drawerUnit), status: v },
                  });
                }}
              >
                <SelectTrigger className="h-9 w-full min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(UnitStatus).map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

          </div>
        ) : null}
      </AppDrawer>

      <UnitFormDialog
        open={unitFormOpen && unitFormEditing != null}
        onOpenChange={(o) => {
          setUnitFormOpen(o);
          if (!o) setUnitFormEditing(null);
        }}
        floorId={fid}
        editing={unitFormEditing}
      />

      <FloorFormDialog
        open={floorFormOpen}
        onOpenChange={setFloorFormOpen}
        buildingId={bid}
        editing={fl}
      />

      <ConfirmAlertDialog
        open={floorToDelete}
        onOpenChange={setFloorToDelete}
        title="Delete floor?"
        description={`Remove “${fl.displayName ?? "this floor"}”? Units on this floor may need to be removed first.`}
        confirmLabel="Delete"
        destructive
        pending={deleteFloor.isPending}
        onConfirm={async () => {
          await deleteFloor.mutateAsync(fid);
          void navigate(`/properties/${String(pid)}/buildings/${String(bid)}`);
        }}
      />

      <ConfirmAlertDialog
        open={unitToDelete != null}
        onOpenChange={(o) => !o && setUnitToDelete(null)}
        title="Delete unit?"
        description={
          unitToDelete
            ? `Remove “${unitToDelete.name ?? unitToDelete.code ?? "this unit"}”?`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        pending={deleteUnit.isPending}
        onConfirm={async () => {
          const id = unitToDelete?.id;
          if (id == null) return;
          await deleteUnit.mutateAsync(id);
        }}
      />

      <Dialog
        open={statusModalUnit != null}
        onOpenChange={(open) => !open && setStatusModalUnit(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change unit status</DialogTitle>
            <DialogDescription>
              {statusModalUnit?.name?.trim() || statusModalUnit?.code?.trim() || "Selected unit"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-[50vh] overflow-y-auto">
            <p className="text-sm font-medium text-stone-700">New status</p>
            <RadioGroup
              value={statusModalValue}
              onValueChange={(v) => setStatusModalValue(v as UnitStatusDto)}
              disabled={statusModalUnit == null || updateUnit.isPending}
              className="grid gap-2"
            >
              {Object.values(UnitStatus).map((status) => {
                const sid = `unit-status-${status}`;
                const selected = statusModalValue === status;
                const description =
                  status === "AVAILABLE"
                    ? "Unit can be booked/rented as normal."
                    : status === "ON_HOLD"
                      ? "Unit is temporarily reserved (holding deposit) — unavailable to others."
                    : status === "OCCUPIED"
                      ? "Unit is leased or in use — counts toward occupancy rate."
                      : status === "MAINTENANCE"
                        ? "Unit is under maintenance and unavailable."
                        : "Unit is disabled and hidden from normal operations.";
                return (
                  <div
                    key={status}
                    className={`flex gap-3 rounded-lg border bg-white p-3 transition-colors ${
                      selected
                        ? "border-stone-400 bg-stone-50 ring-1 ring-stone-300/80"
                        : "border-stone-200 hover:border-stone-300"
                    }`}
                  >
                    <RadioGroupItem value={status} id={sid} className="mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <Label
                        htmlFor={sid}
                        className="cursor-pointer text-sm font-semibold text-stone-900"
                      >
                        {status}
                      </Label>
                      <p className="mt-0.5 text-xs leading-snug text-stone-600">
                        {description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </RadioGroup>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusModalUnit(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!statusModalUnit) return;
                void saveUnitStatus(statusModalUnit, statusModalValue).then(() => {
                  setStatusModalUnit(null);
                });
              }}
              disabled={
                statusModalUnit == null ||
                statusModalValue === (statusModalUnit.status ?? "AVAILABLE") ||
                updateUnit.isPending
              }
            >
              {updateUnit.isPending ? "Saving..." : "Save status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
