import {
  cn,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@repo/ui";
import { Building2, Check, ChevronRight, Cog, GripVertical } from "lucide-react";
import type { OrganizationDto } from "@/shared/types/organization.types";
import {
  orgDetailLine,
  orgInitials,
} from "@/components/shell/useOrganizationSwitcher";

export function OrgTile({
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
          "flex shrink-0 items-center justify-center border border-dashed border-muted-foreground/40 bg-muted text-muted-foreground",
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
  canManageOrganizations: boolean;
  onManage: () => void;
};

export function OrganizationListMenuContent({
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
                "mb-0.5 cursor-pointer items-start gap-2 rounded-lg px-2 py-2",
                isActive && "bg-primary/10",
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
                  className="mt-1 size-4 shrink-0 text-primary"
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

export const organizationMenuContentClassName =
  "w-[min(20rem,calc(100vw-1.5rem))] rounded-xl border border-border bg-popover p-1 shadow-xl";
