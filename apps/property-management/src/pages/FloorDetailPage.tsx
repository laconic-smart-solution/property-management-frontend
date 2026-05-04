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
import { Download, FileSpreadsheet, LayoutGrid, Package, Pencil, Trash2, Upload } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
import { minuteToHourPrice } from "@property-management/lib/pricing";
import { usePrtyBuilding } from "@property-management/shared/queries/prty-building.query";
import {
  useDeletePrtyFloor,
  usePrtyFloor,
} from "@property-management/shared/queries/prty-floor.query";
import { usePrtyProject } from "@property-management/shared/queries/prty-project.query";
import {
  useDownloadPrtyUnitTemplate,
  useDeletePrtyUnit,
  useExportPrtyUnitsExcel,
  usePrtyUnitImportErrors,
  usePrtyUnitImportFilesPage,
  usePrtyUnits,
  usePrtyUnitsPage,
  useUploadPrtyUnitImportFile,
  useUpdatePrtyUnit,
} from "@property-management/shared/queries/prty-unit.query";
import { usePrtyUnitTypes } from "@property-management/shared/queries/prty-unit-type.query";
import type {
  PrtyUnitDto,
  PrtyUnitImportFileDto,
  PrtyUnitImportFilePageRequest,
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

function downloadBlobFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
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
    minimumReservationTimeHours: u.minimumReservationTimeHours,
    availableFromTime: u.availableFromTime,
    availableToTime: u.availableToTime,
    reservable: false,
    bookable: u.bookable ?? false,
    rentable: u.rentable ?? false,
    needApproval: true,
    facility: u.facility ?? false,
    status: (u.status ?? "AVAILABLE") as UnitStatusDto,
  };
}

export function FloorDetailPage() {
  const navigate = useNavigate();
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
  const [importPage, setImportPage] = useState(1);
  const importPageSize = 5;
  const [selectedImport, setSelectedImport] = useState<PrtyUnitImportFileDto | null>(null);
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const importPageRequest = useMemo((): PrtyUnitImportFilePageRequest => ({
    pageNumber: importPage,
    pageSize: importPageSize,
    sortBy: "createdAt",
    sortOrder: "DESC",
  }), [importPage]);

  const unitsPageQuery = usePrtyUnitsPage(unitPageRequest, {
    enabled: floorId != null,
  });
  const importFilesQuery = usePrtyUnitImportFilesPage(importPageRequest, {
    enabled: floorId != null,
    refetchIntervalMs: 5000,
  });
  const importErrorsQuery = usePrtyUnitImportErrors(selectedImport?.id, {
    enabled: selectedImport?.id != null,
  });

  const updateUnit = useUpdatePrtyUnit();
  const deleteFloor = useDeletePrtyFloor();
  const deleteUnit = useDeletePrtyUnit();
  const uploadImportFile = useUploadPrtyUnitImportFile();
  const downloadTemplate = useDownloadPrtyUnitTemplate();
  const exportUnitsExcel = useExportPrtyUnitsExcel();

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
      cell: (r) => minuteToHourPrice(r.pricePerMinute),
    },
    {
      id: "booking",
      header: "Booking",
      sortable: true,
      sortValue: (r) =>
        r.rentable === true ? 2 : r.bookable === true ? 1 : 0,
      cell: (r) => {
        if (r.rentable === true) return "Rentable";
        if (r.bookable === true) return "Bookable";
        return "—";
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

  async function onDownloadTemplate() {
    try {
      const res = await downloadTemplate.mutateAsync();
      downloadBlobFile(res.blob, res.filename);
    } catch (e) {
      showToast.error({
        title: "Could not download template",
        description: getApiErrorMessage(e),
      });
    }
  }

  async function onExportExcel() {
    try {
      const res = await exportUnitsExcel.mutateAsync(unitPageRequest);
      downloadBlobFile(res.blob, res.filename);
    } catch (e) {
      showToast.error({
        title: "Could not export units",
        description: getApiErrorMessage(e),
      });
    }
  }

  async function onImportFilePicked(file: File | null) {
    if (file == null) return;
    try {
      await uploadImportFile.mutateAsync(file);
      setImportPage(1);
    } catch (e) {
      showToast.error({
        title: "Could not upload import file",
        description: getApiErrorMessage(e),
      });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function onDownloadImportErrorsCsv() {
    const rows = importErrorsQuery.data ?? [];
    if (rows.length === 0) return;
    const header = ["rowNumber", "fieldName", "rawValue", "message"];
    const csvRows = [
      header.join(","),
      ...rows.map((r) =>
        [
          r.rowNumber ?? "",
          `"${String(r.fieldName ?? "").replaceAll("\"", "\"\"")}"`,
          `"${String(r.rawValue ?? "").replaceAll("\"", "\"\"")}"`,
          `"${String(r.message ?? "").replaceAll("\"", "\"\"")}"`,
        ].join(","),
      ),
    ];
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8" });
    const importId = selectedImport?.id ?? "import";
    downloadBlobFile(blob, `prty-unit-import-errors-${importId}.csv`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Properties", to: "/properties" },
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
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx"
              className="hidden"
              onChange={(e) => void onImportFilePicked(e.target.files?.[0] ?? null)}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => void onDownloadTemplate()}
              disabled={downloadTemplate.isPending}
            >
              <FileSpreadsheet className="size-4" />
              Template
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void onExportExcel()}
              disabled={exportUnitsExcel.isPending}
            >
              <Download className="size-4" />
              Export Excel
            </Button>
            <Button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadImportFile.isPending}
            >
              <Upload className="size-4" />
              {uploadImportFile.isPending ? "Uploading..." : "Import Excel"}
            </Button>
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

      <Tabs defaultValue="units">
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

      <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-stone-900">Unit import files</h3>
          <span className="text-xs text-stone-500">
            Auto-refresh every 5s
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[42rem] text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-left text-xs uppercase tracking-wide text-stone-500">
                <th className="px-2 py-2">File</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Rows</th>
                <th className="px-2 py-2">Uploaded</th>
                <th className="px-2 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(importFilesQuery.data?.data ?? []).map((f) => (
                <tr key={f.id} className="border-b border-stone-100">
                  <td className="px-2 py-2">{f.fileName ?? `Import #${f.id}`}</td>
                  <td className="px-2 py-2">
                    <StatusBadge>{f.status ?? "UPLOADED"}</StatusBadge>
                  </td>
                  <td className="px-2 py-2">
                    {(f.successRows ?? 0)}/{(f.totalRows ?? 0)} success
                    {(f.failedRows ?? 0) > 0 ? `, ${f.failedRows} failed` : ""}
                  </td>
                  <td className="px-2 py-2">{f.createdAt ? new Date(f.createdAt).toLocaleString() : "—"}</td>
                  <td className="px-2 py-2 text-right">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedImport(f)}
                    >
                      View errors
                    </Button>
                  </td>
                </tr>
              ))}
              {(importFilesQuery.data?.data ?? []).length === 0 && (
                <tr>
                  <td className="px-2 py-6 text-center text-stone-500" colSpan={5}>
                    No import files yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-stone-500">
          <span>
            {importFilesQuery.data?.totalCount ?? 0} import file(s)
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={importPage <= 1}
              onClick={() => setImportPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <span>
              Page {importPage} / {Math.max(1, importFilesQuery.data?.totalPages ?? 1)}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={importPage >= (importFilesQuery.data?.totalPages ?? 1)}
              onClick={() => setImportPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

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
                    {minuteToHourPrice(drawerUnit.pricePerMinute)}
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
                  {drawerUnit.rentable === true
                    ? "Rentable"
                    : drawerUnit.bookable === true
                      ? "Bookable"
                      : "—"}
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

      <Dialog
        open={selectedImport != null}
        onOpenChange={(open) => !open && setSelectedImport(null)}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Import errors</DialogTitle>
            <DialogDescription>
              {selectedImport?.fileName ?? "Selected import"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <div className="text-xs text-stone-600">
              Status: <span className="font-medium">{selectedImport?.status ?? "—"}</span>
              {" · "}
              Success: {selectedImport?.successRows ?? 0}
              {" · "}
              Failed: {selectedImport?.failedRows ?? 0}
            </div>
            <div className="max-h-[45vh] overflow-y-auto rounded-md border border-stone-200">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-stone-50 text-left text-xs uppercase text-stone-500">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Field</th>
                    <th className="px-3 py-2">Raw Value</th>
                    <th className="px-3 py-2">Message</th>
                  </tr>
                </thead>
                <tbody>
                  {(importErrorsQuery.data ?? []).map((e) => (
                    <tr key={e.id} className="border-t border-stone-100">
                      <td className="px-3 py-2">{e.rowNumber ?? "—"}</td>
                      <td className="px-3 py-2">{e.fieldName ?? "—"}</td>
                      <td className="px-3 py-2 break-all text-xs text-stone-600">{e.rawValue ?? "—"}</td>
                      <td className="px-3 py-2">{e.message ?? "—"}</td>
                    </tr>
                  ))}
                  {(importErrorsQuery.data ?? []).length === 0 && (
                    <tr>
                      <td className="px-3 py-6 text-center text-stone-500" colSpan={4}>
                        {importErrorsQuery.isLoading ? "Loading..." : "No row errors."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onDownloadImportErrorsCsv}
              disabled={(importErrorsQuery.data?.length ?? 0) === 0}
            >
              Download errors CSV
            </Button>
            <Button type="button" onClick={() => setSelectedImport(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
