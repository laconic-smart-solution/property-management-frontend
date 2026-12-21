import {
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  Skeleton,
} from "@repo/ui";
import { ChevronsUpDown } from "lucide-react";
import {
  OrganizationListMenuContent,
  OrgTile,
  organizationMenuContentClassName,
} from "@/components/shell/OrganizationSwitcherShared";
import {
  orgSubtitleLine,
  useOrganizationSwitcher,
} from "@/components/shell/useOrganizationSwitcher";

/**
 * The selected organization is the workspace identity at the top of the
 * Deep Forest Charcoal sidebar.
 */
export function SidebarOrganizationSwitcher({ collapsed }: { collapsed: boolean }) {
  const {
    orgs,
    loading,
    selected,
    selectedOrg,
    canManageOrganizations,
    onPick,
    onOpenWorkspaceSelector,
    onManage,
  } = useOrganizationSwitcher();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex items-center gap-2.5 rounded-lg border border-transparent py-1.5 text-left transition-colors",
            "hover:border-sidebar-border hover:bg-sidebar-surface",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-primary focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar",
            "data-[state=open]:border-sidebar-border data-[state=open]:bg-sidebar-surface",
            collapsed ? "w-auto justify-center px-1.5" : "w-full min-w-0 px-2",
          )}
          disabled={loading}
          aria-label="Choose organization"
          title={selectedOrg?.name ?? "Select organization"}
        >
          {loading ? (
            <Skeleton className="size-9 shrink-0 rounded-lg bg-sidebar-surface" />
          ) : (
            <OrgTile org={selectedOrg ?? null} size="md" tone="sidebar" />
          )}
          {!collapsed ? (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold leading-tight text-sidebar-foreground">
                  {selectedOrg ? selectedOrg.name : "Select workspace"}
                </p>
                {selectedOrg ? (
                  <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-wider text-sidebar-muted">
                    {orgSubtitleLine(selectedOrg)}
                  </p>
                ) : null}
              </div>
              {!loading ? (
                <ChevronsUpDown
                  className="size-3.5 shrink-0 text-sidebar-muted"
                  aria-hidden
                />
              ) : null}
            </>
          ) : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className={organizationMenuContentClassName}
        align="start"
        sideOffset={8}
        collisionPadding={12}
      >
        <OrganizationListMenuContent
          loading={loading}
          orgs={orgs}
          selected={selected}
          onPick={onPick}
          onOpenWorkspaceSelector={onOpenWorkspaceSelector}
          canManageOrganizations={canManageOrganizations}
          onManage={onManage}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
