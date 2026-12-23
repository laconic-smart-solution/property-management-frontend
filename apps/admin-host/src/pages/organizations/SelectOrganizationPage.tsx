import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AxiosError } from "axios";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Cog,
  FileBadge2,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Button, Input, Skeleton, ThemeMenu, cn, showToast } from "@repo/ui";
import {
  dispatchAdminOrganizationSelectionChanged,
  readOrganizationIdFromCookie,
  readSessionFromCookies,
  writeOrganizationIdToCookie,
} from "@repo/auth-shared";
import { useAuthStore } from "@repo/auth-ui";
import { OrgLogoAvatar } from "@/components/shell/OrgLogoAvatar";
import {
  hasConfirmedAdminOrgForCurrentSession,
  markAdminOrgConfirmedForSession,
  readLastUsedAdminOrgId,
  sanitizePostOrgSelectPath,
} from "@/lib/admin-org-session";
import { signOutAndRedirect } from "@/lib/auth-actions";
import { organizationService } from "@/shared/services/organization.service";
import {
  getSessionUserNumericId,
  isSessionAdmin,
} from "@/shared/auth/session-user-id";
import type { OrganizationDto } from "@/shared/types/organization.types";

const ORG_PAGE_SIZE = 100;

function extractErrorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    return (
      (err.response?.data as { message?: string } | undefined)?.message ||
      err.message
    );
  }
  if (err instanceof Error) return err.message;
  return "Failed to load organizations";
}

function userInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function SelectOrganizationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isSwitchMode = searchParams.get("switch") === "1";
  const nextPath = useMemo(
    () => sanitizePostOrgSelectPath(searchParams.get("next")),
    [searchParams],
  );

  const storeUser = useAuthStore((s) => s.user);
  const sessionUser = readSessionFromCookies()?.user;
  const user = storeUser ?? sessionUser;

  const displayName = user?.name?.trim() || user?.email?.trim() || "Staff";
  const firstName = displayName.split(/\s+/)[0] || displayName;
  const displayRole = user?.roleName?.trim() || (user?.role === "admin" ? "Platform Admin" : "Staff");
  const canManageOrgs = isSessionAdmin();

  const currentCookieOrgId = readOrganizationIdFromCookie()?.trim() ?? "";
  const canReturnToWorkspace =
    isSwitchMode && hasConfirmedAdminOrgForCurrentSession() && currentCookieOrgId !== "";
  const lastUsedOrgId = useMemo(
    () => readLastUsedAdminOrgId() ?? currentCookieOrgId,
    [currentCookieOrgId],
  );

  const [orgs, setOrgs] = useState<OrganizationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectingId, setSelectingId] = useState<number | null>(null);
  const [autoEnteringName, setAutoEnteringName] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const autoSelectedRef = useRef(false);

  const loadOrganizations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const admin = isSessionAdmin();
      const userId = getSessionUserNumericId();
      if (!admin && userId == null) {
        setOrgs([]);
        return;
      }

      const filter = admin ? undefined : { currentUserId: userId! };
      const collected: OrganizationDto[] = [];
      let pageNumber = 1;
      let totalPages = 1;
      do {
        const { items, meta } = await organizationService.page({
          pageNumber,
          pageSize: ORG_PAGE_SIZE,
          sortBy: "name",
          sortOrder: "ASC",
          filter,
        });
        collected.push(...items);
        totalPages = Math.max(1, meta?.totalPages ?? 1);
        pageNumber += 1;
      } while (pageNumber <= totalPages);

      setOrgs(collected);
    } catch (err: unknown) {
      setError(extractErrorMessage(err));
      setOrgs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrganizations();
  }, [loadOrganizations]);

  const enterOrganization = useCallback(
    (org: OrganizationDto, silent = false) => {
      const id = String(org.id);
      setSelectingId(org.id);
      writeOrganizationIdToCookie(id);
      markAdminOrgConfirmedForSession(id);
      dispatchAdminOrganizationSelectionChanged();
      if (!silent && isSwitchMode) {
        showToast.success({ title: `Switched to ${org.name}` });
      }
      navigate(nextPath, { replace: true });
    },
    [isSwitchMode, navigate, nextPath],
  );

  // Smart auto-enter: single-organization staff go straight in on login.
  useEffect(() => {
    if (
      loading ||
      error ||
      isSwitchMode ||
      autoSelectedRef.current ||
      orgs.length !== 1
    ) {
      return;
    }
    const onlyOrg = orgs[0];
    if (!onlyOrg) return;
    autoSelectedRef.current = true;
    setAutoEnteringName(onlyOrg.name);
    enterOrganization(onlyOrg, true);
  }, [loading, error, isSwitchMode, orgs, enterOrganization]);

  const sortedOrgs = useMemo(() => {
    const priorityId = isSwitchMode ? currentCookieOrgId : lastUsedOrgId;
    return [...orgs].sort((a, b) => {
      const aPriority = String(a.id) === priorityId ? 0 : 1;
      const bPriority = String(b.id) === priorityId ? 0 : 1;
      if (aPriority !== bPriority) return aPriority - bPriority;
      return a.name.localeCompare(b.name);
    });
  }, [orgs, isSwitchMode, currentCookieOrgId, lastUsedOrgId]);

  const filteredOrgs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedOrgs;
    return sortedOrgs.filter((org) => {
      const haystacks = [
        org.name,
        org.code ?? "",
        org.contactEmail ?? "",
        org.registeredAddress ?? "",
        org.companyTaxId ?? "",
        String(org.id),
      ];
      return haystacks.some((h) => h.toLowerCase().includes(q));
    });
  }, [sortedOrgs, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, filteredOrgs.length]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isInputFocused =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";

      if (event.key === "/" && !isInputFocused) {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (filteredOrgs.length === 0 || selectingId != null) return;

      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        if (isInputFocused && event.key === "ArrowRight") return;
        event.preventDefault();
        setActiveIndex((idx) => (idx + 1) % filteredOrgs.length);
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        if (isInputFocused && event.key === "ArrowLeft") return;
        event.preventDefault();
        setActiveIndex((idx) => (idx - 1 + filteredOrgs.length) % filteredOrgs.length);
      } else if (event.key === "Enter" && (!isInputFocused || query.trim() !== "")) {
        const chosen = filteredOrgs[activeIndex];
        if (chosen) {
          event.preventDefault();
          enterOrganization(chosen);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [filteredOrgs, activeIndex, selectingId, query, enterOrganization]);

  if (autoEnteringName) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 text-center">
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Loader2 className="size-7 animate-spin" aria-hidden />
        </div>
        <h1 className="text-lg font-semibold text-foreground">
          Opening {autoEnteringName}…
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Loading your workspace and permissions.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      {/* Top architectural bar — matches the dark forest-charcoal admin sidebar DNA */}
      <header className="shrink-0 border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white ring-1 ring-sidebar-brass/40">
              <Building2 className="size-4.5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-white">
                Property Operations
              </p>
              <p className="truncate text-[11px] text-sidebar-muted">
                Workspace Selection
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {canReturnToWorkspace ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 text-sidebar-foreground hover:bg-sidebar-accent hover:text-white"
                onClick={() => navigate(nextPath)}
              >
                <ArrowLeft className="size-4" aria-hidden />
                <span className="hidden sm:inline">Back to workspace</span>
              </Button>
            ) : null}

            <div className="hidden items-center gap-2.5 rounded-full border border-sidebar-border bg-sidebar-surface px-2.5 py-1 sm:flex">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                {userInitials(displayName)}
              </span>
              <div className="max-w-40 leading-tight">
                <p className="truncate text-xs font-medium text-white">
                  {displayName}
                </p>
                <p className="truncate text-[10px] text-sidebar-muted">
                  {displayRole}
                </p>
              </div>
            </div>

            <div className="[&_button]:border-sidebar-border [&_button]:bg-sidebar-surface [&_button]:text-sidebar-foreground [&_button]:hover:bg-sidebar-accent [&_button]:hover:text-white">
              <ThemeMenu />
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-1.5 text-sidebar-muted hover:bg-sidebar-accent hover:text-white"
              onClick={() => signOutAndRedirect()}
            >
              <LogOut className="size-4" aria-hidden />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Scrollable workspace selection body */}
      <main className="admin-scroll-surface flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
          {/* Header intro */}
          <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brass-ink dark:text-brass">
                <Sparkles className="size-3.5" aria-hidden />
                {isSwitchMode ? "Switch Workspace" : `Welcome back, ${firstName}`}
              </p>
              <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {isSwitchMode
                  ? "Choose another organization"
                  : "Select an organization"}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
                Properties, bookings, contracts, billing, and permissions will scope
                to the organization you pick for this session.
              </p>
            </div>

            {!loading && orgs.length > 0 ? (
              <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-full border border-border bg-card px-2.5 py-1 font-medium text-foreground tabular-nums">
                  {orgs.length} {orgs.length === 1 ? "workspace" : "workspaces"}
                </span>
              </div>
            ) : null}
          </div>

          {/* Search & keyboard hints */}
          {!loading && !error && orgs.length > 0 ? (
            <div className="mb-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  ref={searchInputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name, code, email, or address…"
                  className="h-10 bg-card pl-9 pr-9 shadow-2xs"
                  autoComplete="off"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    aria-label="Clear search"
                  >
                    <X className="size-4" />
                  </button>
                ) : (
                  <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
                    /
                  </kbd>
                )}
              </div>

              <div className="hidden items-center gap-1.5 text-xs text-muted-foreground md:flex">
                <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px]">
                  ↑↓
                </kbd>
                <span>navigate</span>
                <span className="mx-1 opacity-40">·</span>
                <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px]">
                  Enter
                </kbd>
                <span>open</span>
              </div>
            </div>
          ) : null}

          {/* Content states */}
          {loading ? (
            <div
              className="grid gap-3.5 md:grid-cols-2"
              aria-busy="true"
              aria-label="Loading organizations"
            >
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-border bg-card p-5 shadow-2xs"
                >
                  <div className="flex items-start gap-3.5">
                    <Skeleton className="size-12 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-3 w-1/3" />
                      <Skeleton className="h-3 w-5/6" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="rounded-xl border border-destructive/30 bg-card p-6 text-center shadow-2xs">
              <p className="text-sm font-semibold text-foreground">
                Unable to load your organizations
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{error}</p>
              <div className="mt-4 flex justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void loadOrganizations()}
                  className="gap-1.5"
                >
                  <RefreshCw className="size-4" aria-hidden />
                  Try again
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => signOutAndRedirect()}
                >
                  Sign out
                </Button>
              </div>
            </div>
          ) : orgs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center shadow-2xs">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <Building2 className="size-6" aria-hidden />
              </div>
              <h2 className="text-base font-semibold text-foreground">
                {canManageOrgs
                  ? "No organizations created yet"
                  : "No organizations linked to your account"}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
                {canManageOrgs
                  ? "Create your first organization workspace to configure properties, teams, and billing."
                  : "Ask your platform administrator to assign your staff account to an organization workspace."}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                {canManageOrgs ? (
                  <Button type="button" asChild className="gap-1.5">
                    <Link to="/organizations/new">
                      <Plus className="size-4" aria-hidden />
                      Create your first organization
                    </Link>
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => signOutAndRedirect()}
                >
                  Sign out
                </Button>
              </div>
            </div>
          ) : filteredOrgs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center">
              <p className="text-sm font-medium text-foreground">
                No organizations match &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Try searching by a different name, workspace code, or email.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => setQuery("")}
              >
                Clear search
              </Button>
            </div>
          ) : (
            <div
              className="grid gap-3.5 md:grid-cols-2"
              role="listbox"
              aria-label="Available organizations"
            >
              {filteredOrgs.map((org, idx) => {
                const isCurrent =
                  isSwitchMode && String(org.id) === currentCookieOrgId;
                const isLastUsed =
                  !isCurrent && String(org.id) === lastUsedOrgId;
                const isHighlighted = idx === activeIndex;
                const isBusy = selectingId === org.id;

                return (
                  <button
                    key={org.id}
                    type="button"
                    role="option"
                    aria-selected={isHighlighted}
                    disabled={selectingId != null}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => enterOrganization(org)}
                    className={cn(
                      "group relative flex w-full flex-col rounded-xl border bg-card p-5 text-left transition-all duration-150",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      isCurrent
                        ? "border-primary/50 bg-accent/35 shadow-xs"
                        : isHighlighted
                          ? "border-primary/45 shadow-sm ring-1 ring-primary/15"
                          : "border-border shadow-2xs hover:border-primary/40 hover:shadow-sm",
                      selectingId != null && !isBusy && "opacity-60",
                    )}
                  >
                    {/* Top subtle indicator bar for current / last used */}
                    {isCurrent || isLastUsed ? (
                      <span
                        className={cn(
                          "absolute inset-x-4 top-0 h-0.5 rounded-b-full",
                          isCurrent ? "bg-primary" : "bg-brass",
                        )}
                        aria-hidden
                      />
                    ) : null}

                    <div className="flex items-start gap-3.5">
                      <OrgLogoAvatar org={org} size="xl" />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h2 className="truncate text-base font-semibold tracking-tight text-foreground">
                            {org.name}
                          </h2>
                          {isCurrent ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-medium text-primary">
                              <Check className="size-3" aria-hidden />
                              Current
                            </span>
                          ) : isLastUsed ? (
                            <span className="inline-flex shrink-0 items-center rounded-full bg-brass-soft px-2 py-0.5 text-[11px] font-medium text-brass-ink dark:text-brass">
                              Last used
                            </span>
                          ) : null}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          {org.code?.trim() ? (
                            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground/85">
                              {org.code.trim()}
                            </span>
                          ) : null}
                          <span className="font-mono text-[11px] tabular-nums">
                            #{org.id}
                          </span>
                          {org.companyTaxId?.trim() ? (
                            <span className="inline-flex items-center gap-1 truncate text-[11px]">
                              <FileBadge2 className="size-3 shrink-0 opacity-70" aria-hidden />
                              Tax ID set
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Useful distinguishing org metadata */}
                    {(org.registeredAddress?.trim() || org.contactEmail?.trim()) ? (
                      <div className="mt-3.5 space-y-1 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                        {org.registeredAddress?.trim() ? (
                          <p className="flex items-start gap-1.5">
                            <MapPin
                              className="mt-0.5 size-3.5 shrink-0 opacity-65"
                              aria-hidden
                            />
                            <span className="line-clamp-1">
                              {org.registeredAddress.trim()}
                            </span>
                          </p>
                        ) : null}
                        {org.contactEmail?.trim() ? (
                          <p className="flex items-center gap-1.5">
                            <Mail
                              className="size-3.5 shrink-0 opacity-65"
                              aria-hidden
                            />
                            <span className="truncate">
                              {org.contactEmail.trim()}
                            </span>
                          </p>
                        ) : null}
                      </div>
                    ) : null}

                    {/* Footer affordance */}
                    <div className="mt-auto flex items-center justify-between pt-3.5 text-xs font-medium">
                      <span
                        className={cn(
                          "transition-colors",
                          isCurrent || isHighlighted
                            ? "text-primary"
                            : "text-muted-foreground group-hover:text-primary",
                        )}
                      >
                        {isBusy
                          ? "Entering workspace…"
                          : isCurrent
                            ? "Continue in this workspace"
                            : "Open workspace"}
                      </span>
                      {isBusy ? (
                        <Loader2
                          className="size-4 animate-spin text-primary"
                          aria-hidden
                        />
                      ) : (
                        <ArrowRight
                          className={cn(
                            "size-4 transition-transform duration-150",
                            isHighlighted
                              ? "translate-x-0.5 text-primary"
                              : "text-muted-foreground group-hover:translate-x-0.5 group-hover:text-primary",
                          )}
                          aria-hidden
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Platform Admin management footer */}
          {canManageOrgs && !loading && orgs.length > 0 ? (
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-card/80 px-4 py-3 text-xs">
              <p className="text-muted-foreground">
                Platform administrator shortcuts
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" asChild className="h-8 gap-1.5">
                  <Link to="/organizations/new">
                    <Plus className="size-3.5" aria-hidden />
                    New organization
                  </Link>
                </Button>
                <Button type="button" variant="ghost" size="sm" asChild className="h-8 gap-1.5">
                  <Link to="/organizations">
                    <Cog className="size-3.5" aria-hidden />
                    Manage all
                  </Link>
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
