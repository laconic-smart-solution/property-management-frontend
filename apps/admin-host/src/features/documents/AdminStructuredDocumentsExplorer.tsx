import {
  createDocumentApis,
  DocumentManager,
  UploadDocumentsModal,
  type EntityType,
} from "@repo/document-manager";
import { usePagination } from "@repo/hooks";
import {
  Button,
  Skeleton,
  cn,
} from "@repo/ui";
import {
  getAccessToken,
  readOrganizationIdFromCookie,
} from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import {
  createContractApis,
  useServiceContractsPageableQuery,
} from "@repo/contract";
import { bookingService } from "@repo/booking-reservation";
import {
  ALL_KNOWN_MODULES_FOR_ROUTING,
  ModuleId,
  useModuleAuthorization,
} from "@/modules";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { postLilyUsersPageable } from "@/shared/api/lily-users-api";
import {
  lilyUserPrimaryLabel,
  lilyUserSubtitle,
} from "@/shared/lib/lily-user-display";
import { usePrtyBuildingsPage } from "@property-management/shared/queries/prty-building.query";
import { usePrtyFloorsPage } from "@property-management/shared/queries/prty-floor.query";
import { usePrtyProjectsPage } from "@property-management/shared/queries/prty-project.query";
import { usePrtyUnitsPage } from "@property-management/shared/queries/prty-unit.query";
import { svoServiceOfferService } from "@service-offer/shared/services/svo-service-offer.service";
import {
  ArrowLeft,
  Building2,
  CalendarCheck,
  ChevronRight,
  FileSignature,
  FolderOpen,
  Layers,
  Loader2,
  Package,
  Upload,
  Users,
} from "lucide-react";

const PARAM_DOMAIN = "docDomain";
const PARAM_SUBTYPE = "docSubtype";
const PARAM_ENTITY_ID = "docEntityId";

const IDS_PAGE_SIZE_OPTIONS = [12, 24, 48, 96] as const;

/** URL values for {@link PARAM_DOMAIN}. */
export type DocumentsExplorerDomain =
  | "user"
  | "service-offer"
  | "booking"
  | "property"
  | "contract";

/** URL values for {@link PARAM_SUBTYPE} when domain is property. */
export type DocumentsExplorerPropertySubtype = "project" | "building" | "floor" | "unit";

type ExplorerListRow = {
  id: number;
  title: string;
  subtitle?: string;
};

const DOMAIN_OPTIONS: {
  domain: DocumentsExplorerDomain;
  label: string;
  description: string;
  entityType: EntityType | null;
  /** When set, navigating here requires subtype (property branch). */
  needsSubtype: boolean;
  /** Sidebar / route module; used to show or hide this explorer card. */
  moduleId: (typeof ModuleId)[keyof typeof ModuleId];
}[] = [
  {
    domain: "user",
    label: "User management",
    description: "Files linked to a person in your directory",
    entityType: "USER_DOCUMENT",
    needsSubtype: false,
    moduleId: ModuleId.Tenants,
  },
  {
    domain: "service-offer",
    label: "Services",
    description: "Files attached to a catalog service",
    entityType: "SERVICE_OFFER",
    needsSubtype: false,
    moduleId: ModuleId.ServiceOffer,
  },
  {
    domain: "booking",
    label: "Booking reservation",
    description: "Files attached to a customer booking",
    entityType: "CUSTOMER_BOOKING",
    needsSubtype: false,
    moduleId: ModuleId.Bookings,
  },
  {
    domain: "property",
    label: "Property management",
    description: "Project, building, floor, or unit records",
    entityType: null,
    needsSubtype: true,
    moduleId: ModuleId.PropertyManagement,
  },
  {
    domain: "contract",
    label: "Contracts & Agreements",
    description: "Files attached to a service contract",
    entityType: "CONTRACT",
    needsSubtype: false,
    moduleId: ModuleId.ContractAgreement,
  },
];

const PROPERTY_SUBTYPE_OPTIONS: {
  subtype: DocumentsExplorerPropertySubtype;
  label: string;
  entityType: EntityType;
  blurb: string;
}[] = [
  {
    subtype: "project",
    label: "Project",
    entityType: "PROJECT",
    blurb: "Documents scoped to a project record",
  },
  {
    subtype: "building",
    label: "Building",
    entityType: "BUILDING",
    blurb: "Documents scoped to a building record",
  },
  {
    subtype: "floor",
    label: "Floor",
    entityType: "FLOOR",
    blurb: "Documents scoped to a floor record",
  },
  {
    subtype: "unit",
    label: "Unit",
    entityType: "UNIT",
    blurb: "Documents scoped to a unit record",
  },
];

/** User-facing sentence for the ID list header (avoid raw API codes like USER_DOCUMENT). */
function idsListIntro(
  dm: DocumentsExplorerDomain | null,
  st: DocumentsExplorerPropertySubtype | null,
): string {
  if (!dm) return "";
  switch (dm) {
    case "user":
      return "All users in this organization. Open a person to browse or upload documents (same panel as on their profile).";
    case "service-offer":
      return "All catalog services. Open one to browse or upload documents (same panel as on the service detail).";
    case "booking":
      return "All customer bookings. Open one to browse or upload documents (same panel as on the booking detail).";
    case "contract":
      return "All service contracts. Open one to browse or upload documents (same panel as on the contract detail).";
    case "property":
      switch (st) {
        case "project":
          return "All projects. Open one to browse or upload documents (same panel as on the project detail).";
        case "building":
          return "All buildings. Open one to browse or upload documents (same panel as on the building detail).";
        case "floor":
          return "All floors. Open one to browse or upload documents (same panel as on the floor detail).";
        case "unit":
          return "All units. Open one to browse or upload documents (same panel as on the unit detail).";
        default:
          return "Choose a property level above.";
      }
    default:
      return "";
  }
}

/** One-line label beside the numeric id in the list */
function entityRowHeading(
  dm: DocumentsExplorerDomain | null,
  st: DocumentsExplorerPropertySubtype | null,
): string {
  if (!dm) return "Record";
  if (dm === "property") {
    switch (st) {
      case "project":
        return "Project";
      case "building":
        return "Building";
      case "floor":
        return "Floor";
      case "unit":
        return "Unit";
      default:
        return "Property record";
    }
  }
  if (dm === "user") return "User";
  if (dm === "service-offer") return "Service";
  if (dm === "contract") return "Contract";
  return "Booking";
}

function DomainChoiceIcon({ domain }: { domain: DocumentsExplorerDomain }) {
  const cls = "size-5 shrink-0";
  switch (domain) {
    case "user":
      return <Users className={cls} aria-hidden />;
    case "service-offer":
      return <Package className={cls} aria-hidden />;
    case "booking":
      return <CalendarCheck className={cls} aria-hidden />;
    case "property":
      return <Building2 className={cls} aria-hidden />;
    case "contract":
      return <FileSignature className={cls} aria-hidden />;
    default:
      return <FolderOpen className={cls} aria-hidden />;
  }
}

function ListRowIcon({
  domain,
  subtype,
}: {
  domain: DocumentsExplorerDomain | null;
  subtype: DocumentsExplorerPropertySubtype | null;
}) {
  const cls = "size-[18px]";
  if (domain === "user") return <Users className={cls} aria-hidden />;
  if (domain === "service-offer") return <Package className={cls} aria-hidden />;
  if (domain === "booking") return <CalendarCheck className={cls} aria-hidden />;
  if (domain === "contract") return <FileSignature className={cls} aria-hidden />;
  if (domain === "property") {
    if (subtype === "unit") return <Layers className={cls} aria-hidden />;
    return <Building2 className={cls} aria-hidden />;
  }
  return <FolderOpen className={cls} aria-hidden />;
}

function parseDomain(raw: string | null): DocumentsExplorerDomain | null {
  if (
    raw === "user" ||
    raw === "service-offer" ||
    raw === "booking" ||
    raw === "property" ||
    raw === "contract"
  ) {
    return raw;
  }
  return null;
}

function parseSubtype(raw: string | null): DocumentsExplorerPropertySubtype | null {
  if (
    raw === "project" ||
    raw === "building" ||
    raw === "floor" ||
    raw === "unit"
  ) {
    return raw;
  }
  return null;
}

function parsePositiveLong(raw: string | null): number | null {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function resolveEntityType(
  domain: DocumentsExplorerDomain | null,
  subtype: DocumentsExplorerPropertySubtype | null,
): EntityType | null {
  const d = DOMAIN_OPTIONS.find((x) => x.domain === domain);
  if (!d) return null;
  if (!d.needsSubtype) return d.entityType;
  const sub = PROPERTY_SUBTYPE_OPTIONS.find((x) => x.subtype === subtype);
  return sub?.entityType ?? null;
}

function toPositiveId(raw: string | number | null | undefined): number | null {
  const n = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export type AdminStructuredDocumentsExplorerProps = {
  uploadedBy: string;
  documentTypeManageDialog: (ctx: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }) => ReactNode;
};

export function AdminStructuredDocumentsExplorer({
  uploadedBy,
  documentTypeManageDialog,
}: AdminStructuredDocumentsExplorerProps) {
  const apis = useMemo(
    () =>
      createDocumentApis({
        docuApiOrigin: appEnv.docuApiOrigin,
        fileApiOrigin: appEnv.fileApiOrigin,
        getAccessToken: () => getAccessToken() ?? undefined,
      }),
    [],
  );
  const contractApis = useMemo(() => createContractApis(), []);

  const [listUploadEntityId, setListUploadEntityId] = useState<number | null>(null);

  const {
    page,
    pageSize,
    setPage,
    setPageSize,
    searchParams,
    setSearchParams,
  } = usePagination({
    pageParam: "docIdsPage",
    pageSizeParam: "docIdsPageSize",
    defaultPage: 1,
    defaultPageSize: 24,
    maxPageSize: 500,
  });

  const domain = parseDomain(searchParams.get(PARAM_DOMAIN));
  const subtype = parseSubtype(searchParams.get(PARAM_SUBTYPE));
  const entityIdLeaf = parsePositiveLong(searchParams.get(PARAM_ENTITY_ID));

  function patchSearchParams(patch: Record<string, string | null | undefined>) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, raw] of Object.entries(patch)) {
          if (raw == null || raw === "") {
            next.delete(k);
          } else {
            next.set(k, raw);
          }
        }
        return next;
      },
      { replace: true },
    );
  }

  function goRoot() {
    patchSearchParams({
      [PARAM_DOMAIN]: undefined,
      [PARAM_SUBTYPE]: undefined,
      [PARAM_ENTITY_ID]: undefined,
      docIdsPage: undefined,
      docIdsPageSize: undefined,
    });
  }

  function goDomain(d: DocumentsExplorerDomain) {
    patchSearchParams({
      [PARAM_DOMAIN]: d,
      [PARAM_SUBTYPE]: undefined,
      [PARAM_ENTITY_ID]: undefined,
      docIdsPage: undefined,
      docIdsPageSize: undefined,
    });
  }

  function goSubtype(sub: DocumentsExplorerPropertySubtype) {
    patchSearchParams({
      [PARAM_SUBTYPE]: sub,
      [PARAM_ENTITY_ID]: undefined,
      docIdsPage: undefined,
      docIdsPageSize: undefined,
    });
  }

  function goEntity(id: number) {
    patchSearchParams({
      [PARAM_ENTITY_ID]: String(id),
    });
  }

  function clearEntityLeaf() {
    patchSearchParams({
      [PARAM_ENTITY_ID]: undefined,
    });
  }

  const { allowedModules, isLoading } = useModuleAuthorization();
  const effectiveAllowed = isLoading ? ALL_KNOWN_MODULES_FOR_ROUTING : allowedModules;

  const visibleDomainOptions = useMemo(
    () => DOMAIN_OPTIONS.filter((o) => effectiveAllowed.has(o.moduleId)),
    [effectiveAllowed],
  );

  useEffect(() => {
    if (isLoading) return;
    if (domain == null) return;
    const opt = DOMAIN_OPTIONS.find((x) => x.domain === domain);
    if (opt != null && !allowedModules.has(opt.moduleId)) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete(PARAM_DOMAIN);
          next.delete(PARAM_SUBTYPE);
          next.delete(PARAM_ENTITY_ID);
          next.delete("docIdsPage");
          next.delete("docIdsPageSize");
          return next;
        },
        { replace: true },
      );
    }
  }, [isLoading, domain, allowedModules, setSearchParams]);

  const entityTypeResolved = resolveEntityType(domain, subtype);

  const needsSubtypeChoice = domain === "property" && subtype == null;
  const idsListEnabled =
    entityTypeResolved != null && entityIdLeaf == null && !needsSubtypeChoice;

  const organizationId = (() => {
    const raw = readOrganizationIdFromCookie();
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) && n > 0 ? n : null;
  })();

  const usersQ = useQuery({
    queryKey: [
      "documents-explorer",
      "users",
      organizationId,
      page,
      pageSize,
    ] as const,
    queryFn: () =>
      postLilyUsersPageable(
        {
          pageNumber: page,
          pageSize,
          sortBy: "username",
          sortOrder: "ASC",
          filter: {},
        },
        { organizationId },
      ),
    enabled: idsListEnabled && domain === "user",
    placeholderData: (prev) => prev,
  });

  const projectsQ = usePrtyProjectsPage(
    {
      pageNumber: page,
      pageSize,
      sortBy: "name",
      sortOrder: "ASC",
    },
    { enabled: idsListEnabled && domain === "property" && subtype === "project" },
  );

  const buildingsQ = usePrtyBuildingsPage(
    {
      pageNumber: page,
      pageSize,
      sortBy: "name",
      sortOrder: "ASC",
    },
    { enabled: idsListEnabled && domain === "property" && subtype === "building" },
  );

  const floorsQ = usePrtyFloorsPage(
    {
      pageNumber: page,
      pageSize,
      sortBy: "floorNumber",
      sortOrder: "ASC",
    },
    { enabled: idsListEnabled && domain === "property" && subtype === "floor" },
  );

  const unitsQ = usePrtyUnitsPage(
    {
      pageNumber: page,
      pageSize,
      sortBy: "name",
      sortOrder: "ASC",
    },
    { enabled: idsListEnabled && domain === "property" && subtype === "unit" },
  );

  const serviceOffersQ = useQuery({
    queryKey: [
      "documents-explorer",
      "service-offers",
      page,
      pageSize,
    ] as const,
    queryFn: () =>
      svoServiceOfferService.listPage({
        pageNumber: page,
        pageSize,
        sortBy: "updatedAt",
        sortOrder: "DESC",
      }),
    enabled: idsListEnabled && domain === "service-offer",
    placeholderData: (prev) => prev,
  });

  const bookingsQ = useQuery({
    queryKey: ["documents-explorer", "bookings", page, pageSize] as const,
    queryFn: () =>
      bookingService.pageCustomerBookings({
        pageNumber: page,
        pageSize,
        sortBy: "id",
        sortOrder: "DESC",
      }),
    enabled: idsListEnabled && domain === "booking",
    placeholderData: (prev) => prev,
  });

  const contractsQ = useServiceContractsPageableQuery(
    contractApis,
    {
      pageNumber: page,
      pageSize,
      sortBy: "updatedAt",
      sortOrder: "DESC",
      filter: {},
    },
    { enabled: idsListEnabled && domain === "contract" },
  );

  const activeListQ = useMemo(() => {
    if (!idsListEnabled || domain == null) {
      return { isLoading: false, isError: false, isFetching: false };
    }
    switch (domain) {
      case "user":
        return usersQ;
      case "service-offer":
        return serviceOffersQ;
      case "booking":
        return bookingsQ;
      case "contract":
        return contractsQ;
      case "property":
        switch (subtype) {
          case "project":
            return projectsQ;
          case "building":
            return buildingsQ;
          case "floor":
            return floorsQ;
          case "unit":
            return unitsQ;
          default:
            return { isLoading: false, isError: false, isFetching: false };
        }
      default:
        return { isLoading: false, isError: false, isFetching: false };
    }
  }, [
    idsListEnabled,
    domain,
    subtype,
    usersQ,
    serviceOffersQ,
    bookingsQ,
    contractsQ,
    projectsQ,
    buildingsQ,
    floorsQ,
    unitsQ,
  ]);

  const { listRows, totalPages, totalCount } = useMemo(() => {
    const empty = { listRows: [] as ExplorerListRow[], totalPages: 1, totalCount: 0 };
    if (!idsListEnabled || domain == null) return empty;

    if (domain === "user") {
      const rows: ExplorerListRow[] = (usersQ.data?.items ?? []).map((user) => ({
        id: user.id,
        title: lilyUserPrimaryLabel(user),
        subtitle: lilyUserSubtitle(user) ?? `User #${user.id}`,
      }));
      const meta = usersQ.data?.meta;
      return {
        listRows: rows,
        totalPages: Math.max(1, Number(meta?.totalPages ?? 1)),
        totalCount: Number(meta?.totalElements ?? 0),
      };
    }

    if (domain === "service-offer") {
      const rows: ExplorerListRow[] = [];
      for (const offer of serviceOffersQ.data?.items ?? []) {
        const id = toPositiveId(offer.id);
        if (id == null) continue;
        rows.push({
          id,
          title: offer.serviceName || `Service #${id}`,
          subtitle: offer.serviceCode ? `Code ${offer.serviceCode}` : `Service #${id}`,
        });
      }
      const meta = serviceOffersQ.data?.meta;
      return {
        listRows: rows,
        totalPages: Math.max(1, Number(meta?.totalPages ?? 1)),
        totalCount: Number(meta?.totalElements ?? 0),
      };
    }

    if (domain === "booking") {
      const rows: ExplorerListRow[] = [];
      for (const booking of bookingsQ.data?.data ?? []) {
        const id = toPositiveId(booking.id);
        if (id == null) continue;
        const unitLabel = booking.unit_name?.trim() || booking.unit_id;
        rows.push({
          id,
          title: booking.booking_reference || `Booking #${id}`,
          subtitle: [
            booking.customer_name?.trim() || null,
            unitLabel ? `Unit ${unitLabel}` : null,
            booking.booking_date || null,
          ]
            .filter(Boolean)
            .join(" · ") || `Booking #${id}`,
        });
      }
      const total = Number(bookingsQ.data?.totalCount ?? 0);
      const size = Number(bookingsQ.data?.pageSize ?? pageSize);
      return {
        listRows: rows,
        totalPages: Math.max(1, size > 0 ? Math.ceil(total / size) : 1),
        totalCount: total,
      };
    }

    if (domain === "contract") {
      const rows: ExplorerListRow[] = (contractsQ.data?.items ?? []).map((c) => ({
        id: c.id,
        title: `Contract #${c.id}`,
        subtitle: [
          `Customer #${c.customerUserId}`,
          c.contractStartDate && c.contractEndDate
            ? `${c.contractStartDate} → ${c.contractEndDate}`
            : null,
        ]
          .filter(Boolean)
          .join(" · "),
      }));
      const meta = contractsQ.data?.meta;
      return {
        listRows: rows,
        totalPages: Math.max(1, Number(meta?.totalPages ?? 1)),
        totalCount: Number(meta?.totalElements ?? 0),
      };
    }

    if (domain === "property") {
      if (subtype === "project") {
        const rows: ExplorerListRow[] = [];
        for (const p of projectsQ.data?.data ?? []) {
          const id = toPositiveId(p.id);
          if (id == null) continue;
          rows.push({
            id,
            title: p.name?.trim() || `Project #${id}`,
            subtitle: p.status ? `Status ${p.status}` : `Project #${id}`,
          });
        }
        return {
          listRows: rows,
          totalPages: Math.max(1, Number(projectsQ.data?.totalPages ?? 1)),
          totalCount: Number(projectsQ.data?.totalCount ?? 0),
        };
      }
      if (subtype === "building") {
        const rows: ExplorerListRow[] = [];
        for (const b of buildingsQ.data?.data ?? []) {
          const id = toPositiveId(b.id);
          if (id == null) continue;
          rows.push({
            id,
            title: b.name?.trim() || b.code?.trim() || `Building #${id}`,
            subtitle: [
              b.projectName?.trim() || null,
              b.code?.trim() && b.name?.trim() ? `Code ${b.code}` : null,
            ]
              .filter(Boolean)
              .join(" · ") || `Building #${id}`,
          });
        }
        return {
          listRows: rows,
          totalPages: Math.max(1, Number(buildingsQ.data?.totalPages ?? 1)),
          totalCount: Number(buildingsQ.data?.totalCount ?? 0),
        };
      }
      if (subtype === "floor") {
        const rows: ExplorerListRow[] = [];
        for (const f of floorsQ.data?.data ?? []) {
          const id = toPositiveId(f.id);
          if (id == null) continue;
          rows.push({
            id,
            title:
              f.displayName?.trim() ||
              (f.floorNumber != null ? `Floor ${f.floorNumber}` : `Floor #${id}`),
            subtitle: f.buildingCode?.trim()
              ? `Building ${f.buildingCode}`
              : `Floor #${id}`,
          });
        }
        return {
          listRows: rows,
          totalPages: Math.max(1, Number(floorsQ.data?.totalPages ?? 1)),
          totalCount: Number(floorsQ.data?.totalCount ?? 0),
        };
      }
      if (subtype === "unit") {
        const rows: ExplorerListRow[] = [];
        for (const u of unitsQ.data?.data ?? []) {
          const id = toPositiveId(u.id);
          if (id == null) continue;
          rows.push({
            id,
            title: u.name?.trim() || u.code?.trim() || `Unit #${id}`,
            subtitle: [
              u.floorDisplayName?.trim() || null,
              u.code?.trim() && u.name?.trim() ? `Code ${u.code}` : null,
            ]
              .filter(Boolean)
              .join(" · ") || `Unit #${id}`,
          });
        }
        return {
          listRows: rows,
          totalPages: Math.max(1, Number(unitsQ.data?.totalPages ?? 1)),
          totalCount: Number(unitsQ.data?.totalCount ?? 0),
        };
      }
    }

    return empty;
  }, [
    idsListEnabled,
    domain,
    subtype,
    pageSize,
    usersQ.data,
    serviceOffersQ.data,
    bookingsQ.data,
    contractsQ.data,
    projectsQ.data,
    buildingsQ.data,
    floorsQ.data,
    unitsQ.data,
  ]);

  const breadcrumbs: { label: string; onActivate?: () => void }[] = [{ label: "Browse", onActivate: goRoot }];
  if (domain) {
    const label = DOMAIN_OPTIONS.find((x) => x.domain === domain)?.label ?? domain;
    breadcrumbs.push({
      label,
      onActivate: () =>
        patchSearchParams({
          [PARAM_SUBTYPE]: undefined,
          [PARAM_ENTITY_ID]: undefined,
          docIdsPage: undefined,
          docIdsPageSize: undefined,
        }),
    });
  }
  if (domain === "property" && subtype) {
    const sl = PROPERTY_SUBTYPE_OPTIONS.find((x) => x.subtype === subtype)?.label ?? subtype;
    breadcrumbs.push({ label: sl, onActivate: () => patchSearchParams({ [PARAM_ENTITY_ID]: undefined }) });
  }
  if (entityIdLeaf != null) {
    breadcrumbs.push({ label: `ID ${entityIdLeaf}` });
  }

  if (entityIdLeaf != null && entityTypeResolved != null) {
    const detailTitle =
      domain === "user"
        ? `Documents · User #${entityIdLeaf}`
        : "Documents";
    return (
      <div className="w-full space-y-4">
        <div className="rounded-xl border border-stone-200 bg-stone-50/80 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-sm text-stone-600">
            {breadcrumbs.map((b, i) => (
              <span key={`${b.label}-${i}`} className="inline-flex items-center gap-2">
                {i > 0 ? <ChevronRight className="size-3.5 shrink-0 text-stone-300" aria-hidden /> : null}
                {b.onActivate && i < breadcrumbs.length - 1 ? (
                  <button
                    type="button"
                    onClick={b.onActivate}
                    className="font-medium text-primary hover:underline"
                  >
                    {b.label}
                  </button>
                ) : (
                  <span
                    className={i === breadcrumbs.length - 1 ? "font-semibold text-stone-900" : "font-medium"}
                  >
                    {b.label}
                  </span>
                )}
              </span>
            ))}
          </div>
          <p className="mt-2 text-xs text-stone-500">
            Browse folders or use Upload files to add documents for this record.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" className="gap-2" onClick={clearEntityLeaf}>
          <ArrowLeft className="size-4" />
          Back to list
        </Button>
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
          <DocumentManager
            entityType={entityTypeResolved}
            entityId={entityIdLeaf}
            title={detailTitle}
            uploadedBy={uploadedBy}
            paginationPageParam="docPage"
            paginationPageSizeParam="docPageSize"
            prtyApiOrigin={appEnv.prtyApiOrigin}
            getAccessToken={() => getAccessToken() ?? undefined}
            documentTypeManageDialog={documentTypeManageDialog}
          />
        </div>
      </div>
    );
  }

  if (!domain) {
    return (
      <div className="relative z-10 w-full space-y-4">
        <div className="rounded-xl border border-stone-200/80 bg-gradient-to-b from-stone-50/90 to-white px-4 py-3.5">
          <h2 className="text-sm font-semibold text-stone-900">Where are the files?</h2>
          <p className="mt-1 text-sm leading-relaxed text-stone-600">
            Pick a business area. We list all records in that area—open one to browse folders and
            upload documents, same tools as on each screen in the app.
          </p>
        </div>
        {visibleDomainOptions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/60 px-5 py-12 text-center">
            <FolderOpen className="mx-auto size-10 text-stone-300" aria-hidden />
            <p className="mt-3 text-sm font-medium text-stone-700">No areas available</p>
            <p className="mt-1 text-sm text-stone-500">
              Your role does not include any modules with file browse access here, or organization modules are still
              loading.
            </p>
          </div>
        ) : (
        <ul className="space-y-2.5" role="list">
          {visibleDomainOptions.map((opt) => (
            <li key={opt.domain}>
              <button
                type="button"
                onClick={() => goDomain(opt.domain)}
                className={cn(
                  "group flex w-full cursor-pointer items-center gap-4 rounded-xl border border-stone-200 bg-white p-4 text-left shadow-sm transition-all",
                  "hover:border-primary/45 hover:bg-stone-50/90 hover:shadow-md",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                )}
              >
                <span
                  className={cn(
                    "flex size-12 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-700",
                    "transition-colors group-hover:bg-primary/12 group-hover:text-primary",
                  )}
                >
                  <DomainChoiceIcon domain={opt.domain} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-stone-900">{opt.label}</span>
                  <span className="mt-0.5 block text-sm text-stone-500">{opt.description}</span>
                </span>
                <ChevronRight
                  className="size-5 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                  aria-hidden
                />
              </button>
            </li>
          ))}
        </ul>
        )}
      </div>
    );
  }

  if (needsSubtypeChoice) {
    return (
      <div className="relative z-10 w-full space-y-4">
        <Button type="button" variant="ghost" size="sm" className="-ml-2 gap-2 text-stone-600" onClick={goRoot}>
          <ArrowLeft className="size-4" />
          All areas
        </Button>
        <div className="rounded-xl border border-stone-200/80 bg-gradient-to-b from-stone-50/90 to-white px-4 py-3.5">
          <h2 className="text-sm font-semibold text-stone-900">Property records</h2>
          <p className="mt-1 text-sm leading-relaxed text-stone-600">
            Choose the level that matches how documents are attached—project, building, floor, or unit.
          </p>
        </div>
        <ul className="space-y-2.5" role="list">
          {PROPERTY_SUBTYPE_OPTIONS.map((opt) => (
            <li key={opt.subtype}>
              <button
                type="button"
                onClick={() => goSubtype(opt.subtype)}
                className={cn(
                  "group flex w-full cursor-pointer items-center gap-4 rounded-xl border border-stone-200 bg-white p-4 text-left shadow-sm transition-all",
                  "hover:border-primary/45 hover:bg-stone-100 hover:shadow-md",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                )}
              >
                <span
                  className={cn(
                    "flex size-12 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-700",
                    "transition-colors group-hover:bg-primary/12 group-hover:text-primary",
                  )}
                >
                  {opt.subtype === "project" ? (
                    <Building2 className="size-5 shrink-0" aria-hidden />
                  ) : opt.subtype === "unit" ? (
                    <Layers className="size-5 shrink-0" aria-hidden />
                  ) : (
                    <FolderOpen className="size-5 shrink-0" aria-hidden />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-stone-900">{opt.label}</span>
                  <span className="mt-0.5 block text-sm text-stone-500">{opt.blurb}</span>
                </span>
                <ChevronRight
                  className="size-5 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                  aria-hidden
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const listLoading = Boolean(activeListQ.isLoading);
  const listError = Boolean(activeListQ.isError);
  const listFetching = Boolean(activeListQ.isFetching);
  const listEmpty = listRows.length === 0;
  const idRowHeading = entityRowHeading(domain, subtype);

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <nav className="flex flex-wrap items-center gap-1.5 text-sm" aria-label="Location">
          <button type="button" className="font-medium text-primary hover:underline" onClick={goRoot}>
            All areas
          </button>
          <ChevronRight className="size-3.5 shrink-0 text-stone-300" aria-hidden />
          <span className="font-semibold text-stone-900">
            {DOMAIN_OPTIONS.find((x) => x.domain === domain)?.label}
          </span>
          {domain === "property" && subtype ? (
            <>
              <ChevronRight className="size-3.5 shrink-0 text-stone-300" aria-hidden />
              <span className="font-semibold text-stone-900">
                {PROPERTY_SUBTYPE_OPTIONS.find((x) => x.subtype === subtype)?.label}
              </span>
            </>
          ) : null}
        </nav>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0 self-start sm:self-auto"
          onClick={() => {
            if (domain === "property") {
              patchSearchParams({
                [PARAM_SUBTYPE]: undefined,
                [PARAM_ENTITY_ID]: undefined,
                docIdsPage: undefined,
                docIdsPageSize: undefined,
              });
            } else {
              goRoot();
            }
          }}
        >
          {domain === "property" ? "Change property level" : "Change area"}
        </Button>
      </div>

      <p className="text-sm leading-relaxed text-stone-600">{idsListIntro(domain, subtype)}</p>

      {listError ? (
        <div className="rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900">
          We couldn&apos;t load {idRowHeading.toLowerCase()} records for this organization.
        </div>
      ) : listLoading ? (
        <Skeleton className="h-52 w-full rounded-xl" />
      ) : listEmpty ? (
        <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/60 px-5 py-12 text-center">
          <FolderOpen className="mx-auto size-10 text-stone-300" aria-hidden />
          <p className="mt-3 text-sm font-medium text-stone-700">Nothing here yet</p>
          <p className="mt-1 text-sm text-stone-500">
            No {idRowHeading.toLowerCase()} records found for your current organization.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
          <ul className="divide-y divide-stone-100" role="list">
            {listRows.map((row) => (
              <li key={row.id}>
                <div className="flex items-start gap-2 px-3 py-3 sm:items-center sm:gap-3 sm:px-4 sm:py-3.5">
                  <button
                    type="button"
                    onClick={() => goEntity(row.id)}
                    aria-label={`Open documents for ${row.title}`}
                    className={cn(
                      "group flex min-w-0 flex-1 items-start gap-3 text-left transition-colors sm:items-center sm:gap-4",
                      "rounded-lg px-1 py-0.5 hover:bg-stone-50/95",
                      "focus-visible:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:ring-offset-2",
                    )}
                  >
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary sm:mt-0">
                      <ListRowIcon domain={domain} subtype={subtype} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold text-stone-900">
                        {row.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-stone-500">
                        {row.subtitle ?? `${idRowHeading} #${row.id}`}
                        <span className="font-medium text-primary group-hover:underline">
                          {" "}
                          — open documents
                        </span>
                      </span>
                    </span>
                    <ChevronRight
                      className="size-5 shrink-0 text-stone-300 transition-all group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden
                    />
                  </button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 shrink-0 gap-1.5 px-2.5 text-xs"
                    onClick={() => setListUploadEntityId(row.id)}
                  >
                    <Upload className="size-3.5" aria-hidden />
                    Upload
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3 border-t border-stone-100 bg-stone-50/60 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-stone-600">
              Page {page} of {totalPages}
              {totalCount > 0
                ? ` · ${totalCount} ${totalCount === 1 ? "record" : "records"}`
                : null}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="doc-explorer-page-size" className="text-xs font-medium text-stone-600">
                Per page
              </label>
              <select
                id="doc-explorer-page-size"
                className="h-8 rounded-md border border-stone-200 bg-white px-2 text-xs"
                value={
                  IDS_PAGE_SIZE_OPTIONS.includes(pageSize as (typeof IDS_PAGE_SIZE_OPTIONS)[number])
                    ? pageSize
                    : 24
                }
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                {IDS_PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-3 text-xs"
                disabled={page <= 1 || listFetching}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-3 text-xs"
                disabled={page >= totalPages || listFetching}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
              {listFetching ? (
                <Loader2 className="size-4 shrink-0 animate-spin text-stone-400" aria-hidden />
              ) : null}
            </div>
          </div>
        </div>
      )}

      {listUploadEntityId != null && entityTypeResolved != null ? (
        <UploadDocumentsModal
          open
          onOpenChange={(open) => {
            if (!open) setListUploadEntityId(null);
          }}
          entityType={entityTypeResolved}
          entityId={listUploadEntityId}
          apis={apis}
          prtyApiOrigin={appEnv.prtyApiOrigin}
          getAccessToken={() => getAccessToken() ?? undefined}
          uploadedBy={uploadedBy}
          documentTypeManageDialog={documentTypeManageDialog}
          onUploadsFinished={() => setListUploadEntityId(null)}
        />
      ) : null}
    </div>
  );
}
