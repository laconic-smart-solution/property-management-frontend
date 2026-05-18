import {
  createDocumentApis,
  DocumentManager,
  useDistinctDocumentEntityIds,
  type EntityType,
} from "@repo/document-manager";
import { usePagination } from "@repo/hooks";
import {
  Button,
  Skeleton,
  cn,
} from "@repo/ui";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import {
  ALL_KNOWN_MODULES_FOR_ROUTING,
  ModuleId,
  useModuleAuthorization,
} from "@/modules";
import type { ReactNode } from "react";
import { useEffect, useMemo } from "react";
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
      return "These IDs are Lily users that already have files stored. Pick one to open the same documents panel as on the user profile.";
    case "service-offer":
      return "Services that already have uploads. Pick one to open that service’s documents.";
    case "booking":
      return "Bookings that already have uploads. Pick one to open that booking’s documents.";
    case "contract":
      return "Service contracts that already have uploads. Pick one to open the same documents panel as on the contract detail.";
    case "property":
      switch (st) {
        case "project":
          return "Projects that already have uploads. Pick one to open that project’s documents.";
        case "building":
          return "Buildings that already have uploads. Pick one to open that building’s documents.";
        case "floor":
          return "Floors that already have uploads. Pick one to open that floor’s documents.";
        case "unit":
          return "Units that already have uploads. Pick one to open that unit’s documents.";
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

  const distinctQ = useDistinctDocumentEntityIds(
    apis,
    {
      entityType: entityTypeResolved ?? "",
      pageNumber: page,
      pageSize,
    },
    { enabled: idsListEnabled },
  );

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
            You are viewing the same uploads and folder tree as on the corresponding record in the app.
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
            title="Documents"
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
            Pick a business area. We only list records that already have uploads—then you get the same folders and
            document tools as on each screen in the app.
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

  const rows = distinctQ.data?.data ?? [];
  const meta = distinctQ.data?.meta;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);
  const totalCount = meta?.totalElements ?? 0;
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

      {distinctQ.isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900">
          We couldn&apos;t load the list. Ask your team whether the backend exposes{" "}
          <code className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-xs">
            GET /api/v1/docu/documents/distinct-entity-ids
          </code>
          .
        </div>
      ) : distinctQ.isLoading ? (
        <Skeleton className="h-52 w-full rounded-xl" />
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/60 px-5 py-12 text-center">
          <FolderOpen className="mx-auto size-10 text-stone-300" aria-hidden />
          <p className="mt-3 text-sm font-medium text-stone-700">Nothing here yet</p>
          <p className="mt-1 text-sm text-stone-500">
            No records in this area have uploads for your current organization—or files live under another org.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
          <ul className="divide-y divide-stone-100" role="list">
            {rows.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => goEntity(id)}
                  aria-label={`Open documents for ${idRowHeading} ${id}`}
                  className={cn(
                    "group flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors sm:items-center sm:gap-4",
                    "hover:bg-stone-50/95",
                    "focus-visible:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:ring-offset-2",
                  )}
                >
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary sm:mt-0">
                    <FolderOpen className="size-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-[15px] font-semibold text-stone-900">{idRowHeading}</span>
                      <span className="font-mono text-[15px] leading-none text-stone-800 tabular-nums">
                        #{id}
                      </span>
                    </span>
                    <span className="mt-1 block text-xs text-stone-500">
                      Open files &amp; folders
                      <span className="font-medium text-primary group-hover:underline"> — same as detail page</span>
                    </span>
                  </span>
                  <ChevronRight
                    className="size-5 shrink-0 text-stone-300 transition-all group-hover:translate-x-0.5 group-hover:text-primary sm:mt-0"
                    aria-hidden
                  />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3 border-t border-stone-100 bg-stone-50/60 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-stone-600">
              Page {page} of {totalPages}
              {totalCount > 0
                ? ` · ${totalCount} ${totalCount === 1 ? "record" : "records"} with files`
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
                disabled={page <= 1 || distinctQ.isFetching}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-3 text-xs"
                disabled={page >= totalPages || distinctQ.isFetching}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
              {distinctQ.isFetching ? (
                <Loader2 className="size-4 shrink-0 animate-spin text-stone-400" aria-hidden />
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
