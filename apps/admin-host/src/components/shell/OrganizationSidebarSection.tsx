import { useCallback, useEffect, useMemo, useState } from "react";
import { AxiosError } from "axios";
import {
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  showToast,
  Skeleton,
} from "@repo/ui";
import {
  Building2,
  Check,
  ChevronsUpDown,
  Cog,
  ChevronRight,
  GripVertical,
} from "lucide-react";
import {
  clearOrganizationIdCookie,
  readOrganizationIdFromCookie,
  writeOrganizationIdToCookie,
} from "@repo/auth-shared";
import { dispatchAdminOrganizationSelectionChanged } from "@/modules/admin-org-events";
import { organizationService } from "@/shared/services/organization.service";
import type { OrganizationDto } from "@/shared/types/organization.types";
import {
  ADMIN_ORGANIZATIONS_CHANGED,
  type AdminOrganizationsChangedDetail,
} from "@/lib/admin-organizations-changed";
import { getSessionUserNumericId, isSessionAdmin } from "@/shared/auth/session-user-id";
import { useNavigate } from "react-router-dom";

const SIDEBAR_ORG_PAGE_SIZE = 100;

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

function orgSubtitleLine(o: OrganizationDto): string {
  if (o.code?.trim()) return o.code.trim();
  return "Organization";
}

function orgDetailLine(o: OrganizationDto): string {
  const sub = o.code?.trim() ? o.code.trim() : "No code set";
  return `${sub} · #${o.id}`;
}

function OrgTile({
  org,
  className,
  size = "md",
}: {
  org: OrganizationDto | null;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dim =
    size === "sm"
      ? "size-8 text-[10px] rounded-md"
      : size === "lg"
        ? "size-10 text-xs rounded-lg"
        : "size-9 text-xs rounded-lg";
  if (!org) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center border border-dashed border-stone-500/50 bg-stone-800/80 text-stone-500",
          dim,
          className,
        )}
        aria-hidden
      >
        <Building2 className="size-3.5" />
      </span>
    );
  }
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center bg-linear-to-br from-blue-500 to-indigo-600 font-semibold text-white shadow-sm",
        dim,
        className,
      )}
      aria-hidden
    >
      {orgInitials(org.name)}
    </span>
  );
}

type MenuProps = {
  loading: boolean;
  orgs: OrganizationDto[];
  selected: string;
  onPick: (id: string) => void;
  /** Show links to `/organizations` — admins only. */
  canManageOrganizations: boolean;
  onManage: () => void;
};

function OrganizationListMenuContent({
  loading,
  orgs,
  selected,
  onPick,
  canManageOrganizations,
  onManage,
}: MenuProps) {
  if (loading) {
    return (
      <div className="px-2 py-3 text-sm text-muted-foreground">Loading…</div>
    );
  }
  if (orgs.length === 0) {
    return (
      <div className="space-y-1 px-1 py-1">
        <p className="px-2 py-2 text-sm text-muted-foreground">
          {canManageOrganizations
            ? "No organizations yet. Create your first one below."
            : "No organizations are linked to your account."}
        </p>
        {canManageOrganizations ? (
          <DropdownMenuItem
            onClick={onManage}
            className="cursor-pointer items-center gap-2 rounded-lg py-2"
          >
            <Cog className="size-3.5 text-muted-foreground" />
            <span className="text-sm font-medium">Add organization</span>
            <ChevronRight className="ml-auto size-3.5 opacity-40" />
          </DropdownMenuItem>
        ) : null}
      </div>
    );
  }
  return (
    <>
      <DropdownMenuLabel className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        Switch organization
      </DropdownMenuLabel>
      <div className="max-h-72 overflow-y-auto px-0.5">
        {orgs.map((o) => {
          const isActive = String(o.id) === selected;
          return (
            <DropdownMenuItem
              key={o.id}
              onClick={() => onPick(String(o.id))}
              className={cn(
                "mb-0.5 cursor-pointer items-start gap-2 rounded-lg px-2 py-2 data-[state=open]:bg-transparent",
                isActive && "bg-violet-500/10 dark:bg-violet-500/15",
              )}
            >
              <GripVertical
                className="mt-0.5 size-4 shrink-0 text-muted-foreground/40"
                strokeWidth={1.5}
                aria-hidden
              />
              <OrgTile org={o} size="sm" className="mt-0.5" />
              <div className="min-w-0 flex-1 pr-1">
                <p className="text-sm font-semibold leading-tight text-foreground">
                  {o.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {orgDetailLine(o)}
                </p>
              </div>
              {isActive ? (
                <Check
                  className="mt-1 size-4 shrink-0 text-violet-600 dark:text-violet-400"
                  strokeWidth={2.5}
                  aria-hidden
                />
              ) : (
                <span className="size-4 shrink-0" aria-hidden />
              )}
            </DropdownMenuItem>
          );
        })}
      </div>
      {canManageOrganizations ? (
        <>
          <DropdownMenuSeparator className="my-1" />
          <DropdownMenuItem
            onClick={onManage}
            className="cursor-pointer items-center gap-2 rounded-lg py-2"
          >
            <Cog className="size-3.5 text-muted-foreground" />
            <span className="text-sm">Manage organizations</span>
            <ChevronRight className="ml-auto size-3.5 opacity-40" />
          </DropdownMenuItem>
        </>
      ) : null}
    </>
  );
}

export function OrganizationSidebarSection({
  collapsed,
}: {
  collapsed: boolean;
}) {
  const [orgs, setOrgs] = useState<OrganizationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string>(() => {
    return readOrganizationIdFromCookie() ?? "";
  });

  const navigate = useNavigate();

  const canManageOrganizations = isSessionAdmin();

  const loadOrgs = useCallback(async () => {
    setLoading(true);
    try {
      const admin = isSessionAdmin();
      const userId = getSessionUserNumericId();

      if (!admin) {
        if (userId == null) {
          setOrgs([]);
          return;
        }
      }

      const filter = admin ? undefined : { currentUserId: userId! };

      const collected: OrganizationDto[] = [];
      let pageNumber = 1;
      let totalPages = 1;
      do {
        const { items, meta } = await organizationService.page({
          pageNumber,
          pageSize: SIDEBAR_ORG_PAGE_SIZE,
          sortBy: "name",
          sortOrder: "ASC",
          filter,
        });
        collected.push(...items);
        totalPages = Math.max(1, meta?.totalPages ?? 1);
        pageNumber += 1;
      } while (pageNumber <= totalPages);
      setOrgs(collected);
    } catch (e: unknown) {
      showToast.error({ title: errMsg(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrgs();
  }, [loadOrgs]);

  useEffect(() => {
    const handler = (e: Event) => {
      void loadOrgs();
      const detail = (e as CustomEvent<AdminOrganizationsChangedDetail>).detail;
      const rid = detail?.removedId;
      if (rid != null && String(rid) === selected) {
        setSelected("");
        clearOrganizationIdCookie();
        dispatchAdminOrganizationSelectionChanged();
      }
    };
    window.addEventListener(ADMIN_ORGANIZATIONS_CHANGED, handler);
    return () =>
      window.removeEventListener(ADMIN_ORGANIZATIONS_CHANGED, handler);
  }, [loadOrgs, selected]);

  const selectedIdNum = useMemo(
    () => (selected && /^\d+$/.test(selected) ? Number(selected) : null),
    [selected],
  );
  const selectedOrg = useMemo(
    () =>
      selectedIdNum != null ? orgs.find((o) => o.id === selectedIdNum) : null,
    [orgs, selectedIdNum],
  );

  /** After login / when cookie is empty or stale, default to the first org (sorted list). */
  useEffect(() => {
    if (loading || orgs.length === 0) return;

    const inList =
      selected !== "" && orgs.some((o) => String(o.id) === selected);
    if (inList) return;

    const first = orgs[0];
    if (first == null) return;

    const firstId = String(first.id);
    setSelected(firstId);
    writeOrganizationIdToCookie(firstId);
    dispatchAdminOrganizationSelectionChanged();
    navigate(0);
  }, [loading, orgs, selected, navigate]);

  const onPick = (id: string) => {
    setSelected(id);
    if (id) {
      writeOrganizationIdToCookie(id);
      dispatchAdminOrganizationSelectionChanged();
    }
    navigate("/home");
    navigate(0);
  };

  const onManage = () => {
    navigate("/organizations");
  };

  const menu = (
    <OrganizationListMenuContent
      loading={loading}
      orgs={orgs}
      selected={selected}
      onPick={onPick}
      canManageOrganizations={canManageOrganizations}
      onManage={onManage}
    />
  );

  const contentClassName =
    "w-[min(20rem,calc(100vw-1.5rem))] rounded-xl border border-stone-200/90 bg-white p-1 shadow-xl dark:border-stone-700/90 dark:bg-stone-950 dark:shadow-black/30";

  if (collapsed) {
    return (
      <>
        <div className="border-b border-stone-800 px-2 py-2.5">
          <div className="flex justify-center">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "flex items-center justify-center rounded-lg p-0",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-900",
                    selectedOrg &&
                      "ring-1 ring-blue-500/30 ring-offset-2 ring-offset-stone-900",
                  )}
                  title={
                    selectedOrg
                      ? `Current: ${selectedOrg.name}`
                      : "Choose organization"
                  }
                  aria-label="Choose organization"
                >
                  {selectedOrg ? (
                    <OrgTile org={selectedOrg} size="lg" />
                  ) : (
                    <span className="flex size-10 items-center justify-center rounded-lg border-2 border-dashed border-stone-600/60 bg-stone-800/70 text-stone-500">
                      <Building2 className="size-4" />
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className={contentClassName}
                side="right"
                align="start"
                sideOffset={20}
                collisionPadding={12}
              >
                {menu}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className=" border-stone-800 px-2 py-2.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                "flex w-full min-w-0 items-center gap-2.5 rounded-xl border border-stone-600/50 bg-stone-800/40 px-2.5 py-2 text-left transition-colors",
                "hover:border-stone-500/70 hover:bg-stone-800/60",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-900",
              )}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Skeleton className="size-9 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <ChevronsUpDown className="size-4 shrink-0 text-stone-500" />
                </>
              ) : (
                <>
                  <OrgTile org={selectedOrg ?? null} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-stone-100">
                      {selectedOrg ? selectedOrg.name : "Select organization"}
                    </p>
                    <p className="truncate text-xs text-stone-500">
                      {selectedOrg
                        ? orgSubtitleLine(selectedOrg)
                        : "Choose from the list"}
                    </p>
                  </div>
                  <ChevronsUpDown className="size-4 shrink-0 text-stone-500" />
                </>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className={contentClassName}
            side="right"
            align="start"
            sideOffset={12}
            collisionPadding={12}
          >
            {menu}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}
