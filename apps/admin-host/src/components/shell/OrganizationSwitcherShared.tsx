import { useMemo, useState } from "react";
import {
  cn,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  Input,
} from "@repo/ui";
import { ArrowLeftRight, Check, ChevronRight, Cog, Search } from "lucide-react";
import type { OrganizationDto } from "@/shared/types/organization.types";
import { OrgLogoAvatar } from "@/components/shell/OrgLogoAvatar";
import { orgDetailLine } from "@/components/shell/useOrganizationSwitcher";

export function OrgTile({
  org,
  className,
  size = "md",
  tone = "default",
}: {
  org: OrganizationDto | null;
  className?: string;
  size?: "sm" | "md" | "lg";
  tone?: "default" | "sidebar";
}) {
  return (
    <OrgLogoAvatar org={org} size={size} tone={tone} className={className} />
  );
}

type MenuProps = {
  loading: boolean;
  orgs: OrganizationDto[];
  selected: string;
  onPick: (id: string) => void;
  onOpenWorkspaceSelector?: () => void;
  canManageOrganizations: boolean;
  onManage: () => void;
};

export function OrganizationListMenuContent({
  loading,
  orgs,
  selected,
  onPick,
  onOpenWorkspaceSelector,
  canManageOrganizations,
  onManage,
}: MenuProps) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orgs;
    return orgs.filter(
      (o) =>
        o.name.toLowerCase().includes(q) ||
        (o.code ?? "").toLowerCase().includes(q) ||
        String(o.id).includes(q),
    );
  }, [orgs, search]);

  if (loading) {
    return (
      <div className="px-2.5 py-3 text-sm text-muted-foreground">
        Loading workspaces…
      </div>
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
      <DropdownMenuLabel className="flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        <span>Workspaces</span>
        <span className="font-mono text-[10px] font-normal tabular-nums">
          {orgs.length}
        </span>
      </DropdownMenuLabel>

      {orgs.length > 5 ? (
        <div
          className="px-1.5 pb-1.5"
          onKeyDown={(e) => e.stopPropagation()}
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter workspaces…"
              className="h-8 pl-8 text-xs"
            />
          </div>
        </div>
      ) : null}

      <div className="max-h-72 overflow-y-auto px-0.5">
        {filtered.length === 0 ? (
          <p className="px-2.5 py-4 text-center text-xs text-muted-foreground">
            No matching workspace
          </p>
        ) : (
          filtered.map((o) => {
            const isActive = String(o.id) === selected;
            return (
              <DropdownMenuItem
                key={o.id}
                onClick={() => onPick(String(o.id))}
                className={cn(
                  "mb-0.5 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2",
                  isActive && "bg-accent/70",
                )}
              >
                <OrgTile org={o} size="sm" />
                <div className="min-w-0 flex-1 pr-1">
                  <p className="truncate text-sm font-semibold leading-tight text-foreground">
                    {o.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {orgDetailLine(o)}
                  </p>
                </div>
                {isActive ? (
                  <Check
                    className="size-4 shrink-0 text-primary"
                    strokeWidth={2.5}
                    aria-hidden
                  />
                ) : (
                  <span className="size-4 shrink-0" aria-hidden />
                )}
              </DropdownMenuItem>
            );
          })
        )}
      </div>

      <DropdownMenuSeparator className="my-1" />
      {onOpenWorkspaceSelector ? (
        <DropdownMenuItem
          onClick={onOpenWorkspaceSelector}
          className="cursor-pointer items-center gap-2 rounded-lg py-2"
        >
          <ArrowLeftRight className="size-3.5 text-muted-foreground" />
          <span className="text-sm">All workspaces…</span>
          <ChevronRight className="ml-auto size-3.5 opacity-40" />
        </DropdownMenuItem>
      ) : null}
      {canManageOrganizations ? (
        <DropdownMenuItem
          onClick={onManage}
          className="cursor-pointer items-center gap-2 rounded-lg py-2"
        >
          <Cog className="size-3.5 text-muted-foreground" />
          <span className="text-sm">Manage organizations</span>
          <ChevronRight className="ml-auto size-3.5 opacity-40" />
        </DropdownMenuItem>
      ) : null}
    </>
  );
}

export const organizationMenuContentClassName =
  "w-[min(20rem,calc(100vw-1.5rem))] rounded-xl border border-border bg-popover p-1 shadow-xl";
