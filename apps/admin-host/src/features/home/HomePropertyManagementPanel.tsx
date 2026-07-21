import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
  RadioGroup,
  RadioGroupItem,
  Skeleton,
  cn,
  showToast,
} from "@repo/ui";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Layers,
  LayoutGrid,
  ListTree,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { ConfirmAlertDialog } from "@property-management/components/ConfirmAlertDialog";
import {
  ServerPagedTable,
  type Column,
} from "@property-management/components/ServerPagedTable";
import { StatusBadge } from "@property-management/components/StatusBadge";
import { BuildingFormDialog } from "@property-management/features/buildings/components/BuildingFormDialog";
import { floorNeedsStarterLayout } from "@property-management/features/floor-plan/apply-starter-floor-layout";
import { FloorFormDialog } from "@property-management/features/floors/components/FloorFormDialog";
import { ProjectFormDialog } from "@property-management/features/projects/components/ProjectFormDialog";
import { UnitActionsMenu } from "@property-management/features/units/components/UnitActionsMenu";
import { UnitFormDialog } from "@property-management/features/units/components/UnitFormDialog";
import { minuteToHourPriceWhole } from "@property-management/lib/pricing";
import {
  useDeletePrtyBuilding,
  usePrtyBuildingsPage,
} from "@property-management/shared/queries/prty-building.query";
import {
  useDeletePrtyFloor,
  usePrtyFloorsPage,
} from "@property-management/shared/queries/prty-floor.query";
import {
  useDeletePrtyProject,
  usePrtyProjectsPage,
} from "@property-management/shared/queries/prty-project.query";
import {
  useDeletePrtyUnit,
  usePrtyUnitsPage,
  useUpdatePrtyUnit,
} from "@property-management/shared/queries/prty-unit.query";
import { usePrtyUnitTypes } from "@property-management/shared/queries/prty-unit-type.query";
import type {
  PrtyBuildingDto,
  PrtyFloorDto,
  PrtyProjectDto,
  PrtyUnitDto,
  UnitStatusDto,
} from "@property-management/shared/types/prty-api.types";
import { UnitStatus } from "@property-management/types/erd";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { formatHomeMetricValue } from "@/features/home/home-module-summary.map";
import {
  floorPlanPath,
  unitDetailPath,
  unitToUpdateBody,
} from "@/features/home/home-property.utils";

const UNIT_PAGE_SIZE_OPTIONS = [10, 25, 50];
const CAROUSEL_PAGE_SIZE = 50;

/** Dialog mount state — not in the tree until opened. */
type FormMount<T> = { editing: T | null };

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

function HierarchyCarouselRow({
  label,
  loading,
  children,
}: {
  label: string;
  loading?: boolean;
  children: React.ReactNode;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = () => {
    const el = scrollerRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const maxScroll = el.scrollWidth - el.clientWidth;
    const overflows = maxScroll > 2;
    setCanScrollLeft(overflows && el.scrollLeft > 2);
    setCanScrollRight(overflows && el.scrollLeft < maxScroll - 2);
  };

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    updateScrollState();
    // Re-measure after layout settles (images/fonts/async cards).
    const raf = window.requestAnimationFrame(updateScrollState);

    const onScroll = () => updateScrollState();
    el.addEventListener("scroll", onScroll, { passive: true });

    const resizeObserver = new ResizeObserver(() => updateScrollState());
    resizeObserver.observe(el);

    const mutationObserver = new MutationObserver(() => updateScrollState());
    mutationObserver.observe(el, { childList: true, subtree: true });

    return () => {
      window.cancelAnimationFrame(raf);
      el.removeEventListener("scroll", onScroll);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [loading]);

  const scrollBy = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.max(280, el.clientWidth * 0.7),
      behavior: "smooth",
    });
  };

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <div className="relative">
        <div
          ref={scrollerRef}
          className="flex min-w-0 gap-3 overflow-x-auto scroll-smooth py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {loading ? (
            <>
              <Skeleton className="h-40 w-72 shrink-0 rounded-xl" />
              <Skeleton className="h-40 w-72 shrink-0 rounded-xl" />
              <Skeleton className="h-40 w-72 shrink-0 rounded-xl" />
            </>
          ) : (
            children
          )}
        </div>

        {canScrollLeft ? (
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="absolute left-2 top-1/2 z-10 size-9 -translate-y-1/2 rounded-full border border-border bg-background/95 shadow-md backdrop-blur-sm"
            aria-label={`Scroll ${label} left`}
            onClick={() => scrollBy(-1)}
          >
            <ChevronLeft className="size-5" aria-hidden />
          </Button>
        ) : null}

        {canScrollRight ? (
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="absolute right-2 top-1/2 z-10 size-9 -translate-y-1/2 rounded-full border border-border bg-background/95 shadow-md backdrop-blur-sm"
            aria-label={`Scroll ${label} right`}
            onClick={() => scrollBy(1)}
          >
            <ChevronRight className="size-5" aria-hidden />
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function HierarchySelectCard({
  icon: Icon,
  title,
  subtitle,
  metrics,
  active,
  onSelect,
  onEdit,
  onDelete,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  subtitle?: string;
  metrics?: { label: string; value: string }[];
  active?: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={active}
      aria-label={title}
      className={cn(
        "group relative flex h-40 w-72 shrink-0 cursor-pointer flex-col gap-3 rounded-xl border bg-card p-4 text-left shadow-sm transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "border-primary bg-primary/5 ring-2 ring-primary/30"
          : "border-border hover:border-stone-300 hover:bg-muted/40",
      )}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
    >
      <div
        className={cn(
          "absolute right-3 top-3 z-10 flex items-center gap-1",
          "opacity-0 transition-opacity",
          "group-hover:opacity-100 group-focus-within:opacity-100",
        )}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="size-8 rounded-full shadow-sm"
          aria-label={`Edit ${title}`}
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
        >
          <Pencil className="size-3.5" aria-hidden />
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="size-8 rounded-full text-destructive shadow-sm hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Delete ${title}`}
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
        >
          <Trash2 className="size-3.5" aria-hidden />
        </Button>
      </div>

      <div className="flex items-start gap-2.5 pr-20">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg",
            active
              ? "bg-primary text-primary-foreground"
              : "bg-primary/10 text-primary",
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 pt-0.5">
          <p className="truncate text-base font-semibold leading-snug text-foreground">
            {title}
          </p>
          {subtitle ? (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>

      {metrics && metrics.length > 0 ? (
        <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-border/70 pt-3">
          {metrics.slice(0, 3).map((m) => (
            <div key={m.label} className="min-w-0">
              <dt className="truncate text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {m.label}
              </dt>
              <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums text-foreground">
                {m.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

function HierarchyCreateCard({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex h-40 w-72 shrink-0 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 text-muted-foreground transition-colors",
        "hover:border-primary/50 hover:bg-primary/5 hover:text-primary",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:pointer-events-none disabled:opacity-40",
      )}
    >
      <Plus className="size-8" aria-hidden />
      <span className="text-sm font-medium">{label}</span>
    </button>
  );
}

/**
 * Home → Property Management: project / building / floor carousels + units table.
 */
export function HomePropertyManagementPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  const navigate = useNavigate();

  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState<number | null>(null);
  const [selectedFloorId, setSelectedFloorId] = useState<number | null>(null);

  const [unitPage, setUnitPage] = useState(1);
  const [unitPageSize, setUnitPageSize] = useState(10);

  const [projectForm, setProjectForm] = useState<FormMount<PrtyProjectDto> | null>(
    null,
  );
  const [buildingForm, setBuildingForm] = useState<FormMount<PrtyBuildingDto> | null>(
    null,
  );
  const [floorForm, setFloorForm] = useState<FormMount<PrtyFloorDto> | null>(null);
  const [unitForm, setUnitForm] = useState<FormMount<PrtyUnitDto> | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<PrtyProjectDto | null>(
    null,
  );
  const [buildingToDelete, setBuildingToDelete] =
    useState<PrtyBuildingDto | null>(null);
  const [floorToDelete, setFloorToDelete] = useState<PrtyFloorDto | null>(null);
  const [unitToDelete, setUnitToDelete] = useState<PrtyUnitDto | null>(null);
  const [statusModalUnit, setStatusModalUnit] = useState<PrtyUnitDto | null>(null);
  const [statusModalValue, setStatusModalValue] =
    useState<UnitStatusDto>("AVAILABLE");

  const updateUnit = useUpdatePrtyUnit();
  const deleteProject = useDeletePrtyProject();
  const deleteBuilding = useDeletePrtyBuilding();
  const deleteFloor = useDeletePrtyFloor();
  const deleteUnit = useDeletePrtyUnit();
  const unitTypesQ = usePrtyUnitTypes({ enabled: selectedFloorId != null });

  const unitTypeById = useMemo(() => {
    const m = new Map<number, { label: string }>();
    for (const t of unitTypesQ.data ?? []) {
      if (t.id != null) {
        m.set(t.id, { label: t.type ?? `Type #${t.id}` });
      }
    }
    return m;
  }, [unitTypesQ.data]);

  const projectsQ = usePrtyProjectsPage({
    pageNumber: 1,
    pageSize: CAROUSEL_PAGE_SIZE,
    sortBy: "name",
    sortOrder: "ASC",
  });
  const projects = projectsQ.data?.data ?? [];

  useEffect(() => {
    if (projects.length === 0) {
      setSelectedProjectId(null);
      return;
    }
    if (selectedProjectId != null && projects.some((p) => p.id === selectedProjectId)) {
      return;
    }
    setSelectedProjectId(projects[0]?.id ?? null);
  }, [projects, selectedProjectId]);

  const buildingsQ = usePrtyBuildingsPage(
    {
      pageNumber: 1,
      pageSize: CAROUSEL_PAGE_SIZE,
      sortBy: "name",
      sortOrder: "ASC",
      filter: { projectId: selectedProjectId ?? undefined },
    },
    { enabled: selectedProjectId != null },
  );
  const buildings = useMemo(() => {
    const rows = buildingsQ.data?.data ?? [];
    if (selectedProjectId == null) return [];
    return rows.filter(
      (b) => b.projectId == null || b.projectId === selectedProjectId,
    );
  }, [buildingsQ.data?.data, selectedProjectId]);

  useEffect(() => {
    if (selectedProjectId == null) {
      setSelectedBuildingId(null);
      setSelectedFloorId(null);
      setUnitPage(1);
      return;
    }
    if (buildingsQ.isPending) return;
    if (
      selectedBuildingId != null &&
      buildings.some((b) => b.id === selectedBuildingId)
    ) {
      return;
    }
    setSelectedBuildingId(buildings.find((b) => b.id != null)?.id ?? null);
    setSelectedFloorId(null);
    setUnitPage(1);
  }, [
    selectedProjectId,
    buildings,
    buildingsQ.isPending,
    selectedBuildingId,
  ]);

  const floorsQ = usePrtyFloorsPage(
    {
      pageNumber: 1,
      pageSize: CAROUSEL_PAGE_SIZE,
      sortBy: "floorNumber",
      sortOrder: "ASC",
      filter: { buildingId: selectedBuildingId ?? undefined },
    },
    { enabled: selectedBuildingId != null },
  );

  const floors = useMemo(() => {
    const rows = floorsQ.data?.data ?? [];
    if (selectedBuildingId == null) return [];
    return rows.filter(
      (f) => f.buildingId == null || f.buildingId === selectedBuildingId,
    );
  }, [floorsQ.data?.data, selectedBuildingId]);

  useEffect(() => {
    if (selectedBuildingId == null) {
      setSelectedFloorId(null);
      setUnitPage(1);
      return;
    }
    if (floorsQ.isPending) return;
    if (
      selectedFloorId != null &&
      floors.some((f) => f.id === selectedFloorId)
    ) {
      return;
    }
    setSelectedFloorId(floors.find((f) => f.id != null)?.id ?? null);
    setUnitPage(1);
  }, [selectedBuildingId, floors, floorsQ.isPending, selectedFloorId]);

  useEffect(() => {
    setUnitPage(1);
  }, [selectedFloorId, unitPageSize]);

  const unitsQ = usePrtyUnitsPage(
    {
      pageNumber: unitPage,
      pageSize: unitPageSize,
      sortBy: "code",
      sortOrder: "ASC",
      filter: { floorId: selectedFloorId ?? undefined },
    },
    { enabled: selectedFloorId != null },
  );

  const units = unitsQ.data?.data ?? [];
  const unitTotalPages = Math.max(1, unitsQ.data?.totalPages ?? 1);
  const unitTotalCount = unitsQ.data?.totalCount ?? 0;

  const selectedProject = projects.find((p) => p.id === selectedProjectId);
  const selectedBuilding = buildings.find((b) => b.id === selectedBuildingId);
  const selectedFloor = floors.find((f) => f.id === selectedFloorId);

  const onUnitStatus = async (unit: PrtyUnitDto, next: UnitStatusDto) => {
    if (unit.id == null || next === unit.status) return;
    const body = unitToUpdateBody(unit, next);
    if (!body) {
      showToast.error({
        title: "Cannot update unit",
        description: "Assign a unit type (and code/name) before changing status.",
      });
      return;
    }
    await updateUnit.mutateAsync({ id: unit.id, body });
  };

  const unitDetailTo = (unitId: number) => {
    if (
      selectedProjectId == null ||
      selectedBuildingId == null ||
      selectedFloorId == null
    ) {
      return undefined;
    }
    return unitDetailPath(
      selectedProjectId,
      selectedBuildingId,
      selectedFloorId,
      unitId,
    );
  };

  const unitColumns: Column<PrtyUnitDto>[] = useMemo(
    () => [
      {
        id: "code",
        header: "Code",
        sortable: true,
        sortValue: (r) => r.code ?? "",
        cell: (r) => {
          const to = r.id != null ? unitDetailTo(r.id) : undefined;
          if (!to) return <span className="font-mono text-sm">{r.code}</span>;
          return (
            <Link
              className="font-mono text-sm text-primary hover:underline"
              to={to}
              onClick={(e) => e.stopPropagation()}
            >
              {r.code}
            </Link>
          );
        },
      },
      {
        id: "name",
        header: "Name",
        sortable: true,
        sortValue: (r) => r.name ?? "",
        cell: (r) => {
          const to = r.id != null ? unitDetailTo(r.id) : undefined;
          if (!to) {
            return <span className="font-medium text-foreground">{r.name}</span>;
          }
          return (
            <Link
              className="text-left font-medium text-foreground hover:text-primary hover:underline"
              to={to}
              onClick={(e) => e.stopPropagation()}
            >
              {r.name}
            </Link>
          );
        },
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
              ? (unitTypeById.get(r.unitTypeId)?.label ??
                `Type #${r.unitTypeId}`)
              : (r.type ?? "").replaceAll("_", " ") || "—";
          const cls = r.type
            ? typeBadgeClass(r.type)
            : "bg-stone-100 text-stone-800";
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
        cell: (r) => r.capacity ?? "—",
      },
      {
        id: "area",
        header: "Area (sqm)",
        sortable: true,
        sortValue: (r) => r.totalAreaSqm ?? 0,
        cell: (r) => r.totalAreaSqm ?? "—",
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
          if (r.facility === true) {
            return <span className="text-blue-600">Facility</span>;
          }
          const parts: string[] = [];
          if (r.bookable === true) parts.push("Bookable");
          if (r.rentable === true) parts.push("Rentable");
          return parts.length > 0 ? (
            <span className="text-blue-600">{parts.join(", ")}</span>
          ) : (
            "—"
          );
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
            toUnitDetail={r.id != null ? unitDetailTo(r.id) : undefined}
            onEdit={(u) => setUnitForm({ editing: u })}
            onRequestDelete={setUnitToDelete}
            onChangeStatus={(u) => {
              setStatusModalUnit(u);
              setStatusModalValue((u.status ?? "AVAILABLE") as UnitStatusDto);
            }}
          />
        ),
      },
    ],
    [
      selectedProjectId,
      selectedBuildingId,
      selectedFloorId,
      unitTypeById,
    ],
  );

  return (
    <div className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-foreground">
          Property Management
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Select a project, building, and floor. Units for the selected floor
          appear in the table below.
        </p>
      </div>

      {summary && summary.metrics.length > 0 ? (
        <dl className="grid gap-3 sm:grid-cols-3">
          {summary.metrics.map((metric) => (
            <div
              key={metric.key}
              className="rounded-lg border border-border/80 bg-muted/30 px-3 py-2.5"
            >
              <dt className="text-xs font-medium text-muted-foreground">
                {metric.label}
              </dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                {formatHomeMetricValue(metric)}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      <div className="space-y-4 rounded-xl border border-border bg-muted/15 p-4">
        <HierarchyCarouselRow label="Projects" loading={projectsQ.isPending}>
          {projects.map((project) => {
            if (project.id == null) return null;
            return (
              <HierarchySelectCard
                key={project.id}
                icon={ListTree}
                title={project.name ?? `Project #${project.id}`}
                subtitle={
                  project.cityName ??
                  (project.cityId != null ? `City #${project.cityId}` : undefined)
                }
                active={project.id === selectedProjectId}
                metrics={[
                  {
                    label: "Status",
                    value: (project.status ?? "ACTIVE").replaceAll("_", " "),
                  },
                  {
                    label: "City",
                    value:
                      project.cityName ??
                      (project.cityId != null ? `#${project.cityId}` : "—"),
                  },
                  {
                    label: "TZ",
                    value: project.timezone ?? "—",
                  },
                ]}
                onSelect={() => setSelectedProjectId(project.id!)}
                onEdit={() => setProjectForm({ editing: project })}
                onDelete={() => setProjectToDelete(project)}
              />
            );
          })}
          <HierarchyCreateCard
            label="New project"
            onClick={() => setProjectForm({ editing: null })}
          />
        </HierarchyCarouselRow>

        <HierarchyCarouselRow
          label="Buildings"
          loading={selectedProjectId != null && buildingsQ.isPending}
        >
          {selectedProjectId == null ? (
            <p className="flex h-40 items-center px-2 text-sm text-muted-foreground">
              Select a project first.
            </p>
          ) : (
            <>
              {buildings.map((building) => {
                if (building.id == null) return null;
                return (
                  <HierarchySelectCard
                    key={building.id}
                    icon={Building2}
                    title={
                      building.name ?? building.code ?? `Building #${building.id}`
                    }
                    subtitle={building.code ?? undefined}
                    active={building.id === selectedBuildingId}
                    metrics={[
                      {
                        label: "Floors",
                        value:
                          building.totalFloorCount != null
                            ? String(building.totalFloorCount)
                            : "—",
                      },
                      {
                        label: "Units",
                        value:
                          building.totalUnitCount != null
                            ? String(building.totalUnitCount)
                            : "—",
                      },
                      {
                        label: "Status",
                        value: (building.status ?? "ACTIVE").replaceAll(
                          "_",
                          " ",
                        ),
                      },
                    ]}
                    onSelect={() => setSelectedBuildingId(building.id!)}
                    onEdit={() => setBuildingForm({ editing: building })}
                    onDelete={() => setBuildingToDelete(building)}
                  />
                );
              })}
              <HierarchyCreateCard
                label="New building"
                onClick={() => setBuildingForm({ editing: null })}
              />
            </>
          )}
        </HierarchyCarouselRow>

        <HierarchyCarouselRow
          label="Floors"
          loading={selectedBuildingId != null && floorsQ.isPending}
        >
          {selectedBuildingId == null ? (
            <p className="flex h-40 items-center px-2 text-sm text-muted-foreground">
              Select a building first.
            </p>
          ) : (
            <>
              {floors.map((floor) => {
                if (floor.id == null) return null;
                const needsLayout = floorNeedsStarterLayout(floor);
                return (
                  <HierarchySelectCard
                    key={floor.id}
                    icon={Layers}
                    title={
                      floor.displayName ??
                      `Floor ${floor.floorNumber ?? floor.id}`
                    }
                    subtitle={
                      needsLayout
                        ? "Needs layout"
                        : `Floor #${floor.floorNumber ?? "—"}`
                    }
                    active={floor.id === selectedFloorId}
                    metrics={[
                      {
                        label: "Units",
                        value:
                          floor.totalUnitCount != null
                            ? String(floor.totalUnitCount)
                            : "—",
                      },
                      {
                        label: "Area",
                        value:
                          floor.totalAreaSqm != null
                            ? String(floor.totalAreaSqm)
                            : "—",
                      },
                      {
                        label: "Status",
                        value: (floor.status ?? "ACTIVE").replaceAll("_", " "),
                      },
                    ]}
                    onSelect={() => setSelectedFloorId(floor.id!)}
                    onEdit={() => setFloorForm({ editing: floor })}
                    onDelete={() => setFloorToDelete(floor)}
                  />
                );
              })}
              <HierarchyCreateCard
                label="New floor"
                onClick={() => setFloorForm({ editing: null })}
              />
            </>
          )}
        </HierarchyCarouselRow>
      </div>

      <section className="space-y-3 rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">Units</p>
            <p className="truncate text-xs text-muted-foreground">
              {[
                selectedProject?.name,
                selectedBuilding?.name ?? selectedBuilding?.code,
                selectedFloor?.displayName,
              ]
                .filter(Boolean)
                .join(" · ") || "Select a floor to load units"}
            </p>
          </div>
          {selectedProjectId != null &&
          selectedBuildingId != null &&
          selectedFloorId != null ? (
            <Button type="button" variant="outline" size="sm" asChild>
              <Link
                to={floorPlanPath(
                  selectedProjectId,
                  selectedBuildingId,
                  selectedFloorId,
                )}
                className="gap-1.5"
              >
                <LayoutGrid className="size-3.5" aria-hidden />
                Floor plan
              </Link>
            </Button>
          ) : null}
        </div>

        <div className="px-4 pb-4">
          {selectedFloorId == null ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Select a project, building, and floor to list units.
            </p>
          ) : unitsQ.isPending && units.length === 0 ? (
            <div className="space-y-2 py-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : (
            <ServerPagedTable
              columns={unitColumns}
              rows={units}
              getRowKey={(r) => String(r.id)}
              pageNumber={unitPage}
              pageSize={unitPageSize}
              totalPages={unitTotalPages}
              totalCount={unitTotalCount}
              onPageChange={setUnitPage}
              onPageSizeChange={(size) => {
                setUnitPageSize(size);
                setUnitPage(1);
              }}
              pageSizeOptions={UNIT_PAGE_SIZE_OPTIONS}
              isLoading={unitsQ.isFetching}
              onRowClick={(row) => {
                if (
                  row.id == null ||
                  selectedProjectId == null ||
                  selectedBuildingId == null ||
                  selectedFloorId == null
                ) {
                  return;
                }
                navigate(
                  unitDetailPath(
                    selectedProjectId,
                    selectedBuildingId,
                    selectedFloorId,
                    row.id,
                  ),
                );
              }}
              getRowAriaLabel={(row) =>
                `Open unit ${row.code ?? row.name ?? row.id ?? ""}`
              }
              empty={
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No units on this floor yet. Add them from the floor plan.
                </p>
              }
            />
          )}
        </div>
      </section>

      {projectForm ? (
        <ProjectFormDialog
          open
          onOpenChange={(open) => {
            if (!open) setProjectForm(null);
          }}
          editing={projectForm.editing}
        />
      ) : null}

      {buildingForm && selectedProjectId != null ? (
        <BuildingFormDialog
          open
          onOpenChange={(open) => {
            if (!open) setBuildingForm(null);
          }}
          projectId={selectedProjectId}
          editing={buildingForm.editing}
        />
      ) : null}

      {floorForm && selectedBuildingId != null ? (
        <FloorFormDialog
          open
          onOpenChange={(open) => {
            if (!open) setFloorForm(null);
          }}
          buildingId={selectedBuildingId}
          editing={floorForm.editing}
        />
      ) : null}

      {unitForm && selectedFloorId != null && unitForm.editing != null ? (
        <UnitFormDialog
          open
          onOpenChange={(open) => {
            if (!open) setUnitForm(null);
          }}
          floorId={selectedFloorId}
          editing={unitForm.editing}
        />
      ) : null}

      {unitToDelete ? (
        <ConfirmAlertDialog
          open
          onOpenChange={(open) => {
            if (!open) setUnitToDelete(null);
          }}
          title="Delete unit?"
          description={`Remove “${unitToDelete.name ?? unitToDelete.code ?? "this unit"}”?`}
          confirmLabel="Delete"
          destructive
          pending={deleteUnit.isPending}
          onConfirm={async () => {
            const id = unitToDelete.id;
            if (id == null) return;
            await deleteUnit.mutateAsync(id);
            setUnitToDelete(null);
          }}
        />
      ) : null}

      {projectToDelete ? (
        <ConfirmAlertDialog
          open
          onOpenChange={(open) => {
            if (!open) setProjectToDelete(null);
          }}
          title="Delete project?"
          description={`Remove “${projectToDelete.name ?? "this project"}”? This cannot be undone.`}
          confirmLabel="Delete"
          destructive
          pending={deleteProject.isPending}
          onConfirm={async () => {
            const id = projectToDelete.id;
            if (id == null) return;
            await deleteProject.mutateAsync(id);
            setProjectToDelete(null);
            if (selectedProjectId === id) setSelectedProjectId(null);
          }}
        />
      ) : null}

      {buildingToDelete ? (
        <ConfirmAlertDialog
          open
          onOpenChange={(open) => {
            if (!open) setBuildingToDelete(null);
          }}
          title="Delete building?"
          description={`Remove “${buildingToDelete.name ?? buildingToDelete.code ?? "this building"}”? Floors and units may be affected.`}
          confirmLabel="Delete"
          destructive
          pending={deleteBuilding.isPending}
          onConfirm={async () => {
            const id = buildingToDelete.id;
            if (id == null) return;
            await deleteBuilding.mutateAsync(id);
            setBuildingToDelete(null);
            if (selectedBuildingId === id) setSelectedBuildingId(null);
          }}
        />
      ) : null}

      {floorToDelete ? (
        <ConfirmAlertDialog
          open
          onOpenChange={(open) => {
            if (!open) setFloorToDelete(null);
          }}
          title="Delete floor?"
          description={`Remove “${floorToDelete.displayName ?? "this floor"}”? Units on this floor may need to be removed first.`}
          confirmLabel="Delete"
          destructive
          pending={deleteFloor.isPending}
          onConfirm={async () => {
            const id = floorToDelete.id;
            if (id == null) return;
            await deleteFloor.mutateAsync(id);
            setFloorToDelete(null);
            if (selectedFloorId === id) setSelectedFloorId(null);
          }}
        />
      ) : null}

      {statusModalUnit ? (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setStatusModalUnit(null);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Change unit status</DialogTitle>
              <DialogDescription>
                {statusModalUnit.name?.trim() ||
                  statusModalUnit.code?.trim() ||
                  "Selected unit"}
              </DialogDescription>
            </DialogHeader>
            <div className="max-h-[50vh] space-y-3 overflow-y-auto">
              <p className="text-sm font-medium text-muted-foreground">
                New status
              </p>
              <RadioGroup
                value={statusModalValue}
                onValueChange={(v) => setStatusModalValue(v as UnitStatusDto)}
                disabled={updateUnit.isPending}
                className="grid gap-2"
              >
                {Object.values(UnitStatus).map((status) => {
                  const sid = `home-unit-status-${status}`;
                  const selected = statusModalValue === status;
                  const description =
                    status === "AVAILABLE"
                      ? "Unit can be booked/rented as normal."
                      : status === "ON_HOLD"
                        ? "Unit is temporarily reserved — unavailable to others."
                        : status === "OCCUPIED"
                          ? "Unit is leased or in use."
                          : status === "MAINTENANCE"
                            ? "Unit is under maintenance and unavailable."
                            : "Unit is disabled and hidden from normal operations.";
                  return (
                    <div
                      key={status}
                      className={cn(
                        "flex gap-3 rounded-lg border bg-card p-3 transition-colors",
                        selected
                          ? "border-primary/40 bg-primary/5 ring-1 ring-primary/20"
                          : "border-border hover:border-stone-300",
                      )}
                    >
                      <RadioGroupItem
                        value={status}
                        id={sid}
                        className="mt-0.5 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <Label
                          htmlFor={sid}
                          className="cursor-pointer text-sm font-semibold text-foreground"
                        >
                          {status}
                        </Label>
                        <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
                          {description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </RadioGroup>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStatusModalUnit(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={
                  statusModalValue ===
                    (statusModalUnit.status ?? "AVAILABLE") ||
                  updateUnit.isPending
                }
                onClick={() => {
                  void onUnitStatus(statusModalUnit, statusModalValue).then(
                    () => setStatusModalUnit(null),
                  );
                }}
              >
                {updateUnit.isPending ? "Saving…" : "Save status"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
