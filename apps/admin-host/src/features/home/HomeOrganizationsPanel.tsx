import { useCallback, useEffect, useMemo, useState } from "react";
import { AxiosError } from "axios";
import {
  Button,
  Input,
  Label,
  Skeleton,
  cn,
  showToast,
} from "@repo/ui";
import {
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shell/PageHeader";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { ModulePageShell } from "@/features/home/ModulePageShell";
import { HomeStaggerGroup, HomeStaggerItem } from "@/features/home/HomeStagger";
import {
  dispatchAdminOrganizationSelectionChanged,
  readOrganizationIdFromCookie,
  writeOrganizationIdToCookie,
} from "@repo/auth-shared";
import { organizationService } from "@/shared/services/organization.service";
import type { OrganizationDto } from "@/shared/types/organization.types";
import {
  ADMIN_ORGANIZATIONS_CHANGED,
  type AdminOrganizationsChangedDetail,
} from "@/lib/admin-organizations-changed";
import { getSessionUserNumericId, isSessionAdmin } from "@/shared/auth/session-user-id";

const PAGE_SIZE = 12;

function errMsg(e: unknown): string {
  if (e instanceof AxiosError) {
    return (
      (e.response?.data as { message?: string } | undefined)?.message ||
      e.message
    );
  }
  if (e instanceof Error) return e.message;
  return "Failed to load organizations";
}

function orgInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${(parts[0]![0] ?? "").toUpperCase()}${(parts[1]![0] ?? "").toUpperCase()}`;
}

/**
 * Home → Organizations tab: list + switch active org on one page.
 */
export function HomeOrganizationsPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  const navigate = useNavigate();
  const [rows, setRows] = useState<OrganizationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [switchingId, setSwitchingId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [nameFilterDraft, setNameFilterDraft] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedId, setSelectedId] = useState(
    () => readOrganizationIdFromCookie() ?? "",
  );
  const [selectedOrgDetail, setSelectedOrgDetail] =
    useState<OrganizationDto | null>(null);

  const canManage = isSessionAdmin();

  useEffect(() => {
    const t = window.setTimeout(() => {
      setNameFilter(nameFilterDraft.trim());
    }, 400);
    return () => window.clearTimeout(t);
  }, [nameFilterDraft]);

  useEffect(() => {
    setPage(1);
  }, [nameFilter]);

  const listFilter = useMemo(() => {
    const admin = isSessionAdmin();
    const userId = getSessionUserNumericId();
    const filter: { name?: string; currentUserId?: number } = {};
    if (nameFilter) filter.name = nameFilter;
    if (!admin && userId != null) filter.currentUserId = userId;
    return Object.keys(filter).length > 0 ? filter : undefined;
  }, [nameFilter]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (!isSessionAdmin() && getSessionUserNumericId() == null) {
        setRows([]);
        setTotalElements(0);
        setTotalPages(1);
        return;
      }

      const { items, meta } = await organizationService.page({
        pageNumber: page,
        pageSize: PAGE_SIZE,
        sortBy: "name",
        sortOrder: "ASC",
        filter: listFilter,
      });
      setRows(items);
      setTotalElements(Number(meta?.totalElements ?? items.length));
      setTotalPages(Math.max(1, Number(meta?.totalPages ?? 1)));
    } catch (e: unknown) {
      showToast.error({ title: errMsg(e) });
      setRows([]);
      setTotalElements(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [page, listFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const handler = (e: Event) => {
      void load();
      const detail = (e as CustomEvent<AdminOrganizationsChangedDetail>).detail;
      if (
        detail?.removedId != null &&
        String(detail.removedId) === selectedId
      ) {
        setSelectedId("");
      }
    };
    window.addEventListener(ADMIN_ORGANIZATIONS_CHANGED, handler);
    return () =>
      window.removeEventListener(ADMIN_ORGANIZATIONS_CHANGED, handler);
  }, [load, selectedId]);

  const selectedOrg = useMemo(() => {
    if (!selectedId) return null;
    return (
      rows.find((o) => String(o.id) === selectedId) ?? selectedOrgDetail
    );
  }, [rows, selectedId, selectedOrgDetail]);

  useEffect(() => {
    if (!selectedId || !/^\d+$/.test(selectedId)) {
      setSelectedOrgDetail(null);
      return;
    }
    if (rows.some((o) => String(o.id) === selectedId)) {
      setSelectedOrgDetail(null);
      return;
    }
    let cancelled = false;
    void organizationService
      .getById(Number(selectedId))
      .then((org) => {
        if (!cancelled) setSelectedOrgDetail(org);
      })
      .catch(() => {
        if (!cancelled) setSelectedOrgDetail(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId, rows]);

  const switchTo = (org: OrganizationDto) => {
    const id = String(org.id);
    if (id === selectedId) return;
    setSwitchingId(org.id);
    setSelectedId(id);
    writeOrganizationIdToCookie(id);
    dispatchAdminOrganizationSelectionChanged();
    showToast.success({ title: `Switched to ${org.name}` });
    // Reload so module APIs pick up the new org context; stay on home.
    navigate("/home");
    navigate(0);
  };

  return (
    <ModulePageShell summary={summary}>
      <PageHeader
        breadcrumbs={[{ label: "Organizations" }]}
        title="Organizations"
        description="Browse workspaces and switch the active organization for this session."
        actions={
          canManage ? (
            <Button type="button" variant="outline" size="sm" asChild>
              <Link to="/organizations">Full management</Link>
            </Button>
          ) : undefined
        }
      />

      <div
        className={cn(
          "flex items-center gap-3 rounded-lg border px-3 py-2.5",
          selectedOrg
            ? "border-primary/30 bg-primary/5"
            : "border-dashed border-border bg-muted/30",
        )}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-blue-500 to-indigo-600 text-xs font-semibold text-white">
          {selectedOrg ? orgInitials(selectedOrg.name) : (
            <Building2 className="size-4" aria-hidden />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Active organization
          </p>
          <p className="truncate text-sm font-semibold text-foreground">
            {selectedOrg
              ? selectedOrg.name
              : selectedId
                ? `Organization #${selectedId}`
                : "None selected"}
          </p>
          {selectedOrg?.code ? (
            <p className="truncate text-xs text-muted-foreground">
              {selectedOrg.code}
            </p>
          ) : null}
        </div>
        {selectedOrg ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
            <Check className="size-3" aria-hidden />
            Active
          </span>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="home-org-filter-name" className="text-xs">
          Filter by name
        </Label>
        <div className="relative max-w-md">
          <Search
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="home-org-filter-name"
            value={nameFilterDraft}
            onChange={(e) => setNameFilterDraft(e.target.value)}
            placeholder="Search organizations…"
            className="h-10 pl-9"
            autoComplete="off"
          />
        </div>
      </div>

      {loading ? (
        <ul className="grid gap-3 sm:grid-cols-2" role="list" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <li
              key={i}
              className="rounded-xl border border-border bg-card p-4 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
                <Skeleton className="h-8 w-20 rounded-md" />
              </div>
            </li>
          ))}
        </ul>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 px-6 py-10 text-center">
          <p className="text-sm font-medium text-foreground">
            {nameFilter ? "No matching organizations" : "No organizations yet"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {nameFilter
              ? "Try a different name filter."
              : canManage
                ? "Create one from full management to get started."
                : "No organizations are linked to your account."}
          </p>
        </div>
      ) : (
        <>
          <HomeStaggerGroup className="grid gap-3 sm:grid-cols-2" role="list" indexed>
            {rows.map((org, index) => {
              const isActive = String(org.id) === selectedId;
              const busy = switchingId === org.id;
              return (
                <HomeStaggerItem
                  key={org.id}
                  custom={index}
                  indexed
                  className="list-none"
                >
                  <div
                    className={cn(
                      "flex h-full flex-col gap-3 rounded-xl border p-4 shadow-sm transition-colors",
                      isActive
                        ? "border-primary/40 bg-primary/5"
                        : "border-border bg-card hover:border-stone-300",
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-blue-500 to-indigo-600 text-xs font-semibold text-white">
                        {orgInitials(org.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {org.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {org.code?.trim() || "No code"} · #{org.id}
                        </p>
                      </div>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border/80 pt-3">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                          <Check className="size-3.5" aria-hidden />
                          Current session
                        </span>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          className="h-8"
                          disabled={busy}
                          onClick={() => switchTo(org)}
                        >
                          Switch to this org
                        </Button>
                      )}
                      {canManage ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 ml-auto"
                          asChild
                        >
                          <Link to={`/organizations/${org.id}`}>Details</Link>
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </HomeStaggerItem>
              );
            })}
          </HomeStaggerGroup>

          <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Showing {rows.length} of {totalElements} organization
              {totalElements === 1 ? "" : "s"}
              {totalPages > 1 ? ` · Page ${page} of ${totalPages}` : null}
            </p>
            {totalPages > 1 ? (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading || page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="gap-1"
                >
                  <ChevronLeft className="size-4" aria-hidden />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading || page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="gap-1"
                >
                  Next
                  <ChevronRight className="size-4" aria-hidden />
                </Button>
              </div>
            ) : null}
          </div>
        </>
      )}
    </ModulePageShell>
  );
}
