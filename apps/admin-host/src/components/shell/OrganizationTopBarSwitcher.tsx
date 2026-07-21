import {
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  Skeleton,
} from "@repo/ui";
import { Building2, ChevronsUpDown } from "lucide-react";
import {
  OrganizationListMenuContent,
  OrgTile,
  organizationMenuContentClassName,
} from "@/components/shell/OrganizationSwitcherShared";
import { useOrganizationSwitcher } from "@/components/shell/useOrganizationSwitcher";

/** Compact single-line org control for the redesigned top bar. */
export function OrganizationTopBarSwitcher() {
  const {
    orgs,
    loading,
    selected,
    selectedOrg,
    canManageOrganizations,
    onPick,
    onManage,
  } = useOrganizationSwitcher();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex h-9 max-w-[11rem] min-w-0 items-center gap-2 rounded-lg px-2 text-left transition-colors sm:max-w-[15rem] sm:px-2.5",
            "border border-transparent bg-transparent",
            "hover:border-border/80 hover:bg-muted/70",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
            "data-[state=open]:border-border/80 data-[state=open]:bg-muted/70",
          )}
          disabled={loading}
          aria-label="Choose organization"
          title={selectedOrg?.name}
        >
          {loading ? (
            <>
              <Skeleton className="size-7 shrink-0 rounded-md" />
              <Skeleton className="hidden h-3.5 w-20 sm:block" />
              <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
            </>
          ) : (
            <>
              {selectedOrg ? (
                <OrgTile org={selectedOrg} size="sm" />
              ) : (
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-dashed border-muted-foreground/40 text-muted-foreground">
                  <Building2 className="size-3.5" />
                </span>
              )}
              <span className="hidden min-w-0 flex-1 truncate text-sm font-medium text-foreground sm:inline">
                {selectedOrg ? selectedOrg.name : "Organization"}
              </span>
              <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className={organizationMenuContentClassName}
        align="end"
        sideOffset={8}
        collisionPadding={12}
      >
        <OrganizationListMenuContent
          loading={loading}
          orgs={orgs}
          selected={selected}
          onPick={onPick}
          canManageOrganizations={canManageOrganizations}
          onManage={onManage}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
