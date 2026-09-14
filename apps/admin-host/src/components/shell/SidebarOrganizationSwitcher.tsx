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
import { useOrganizationSwitcher } from "@/components/shell/useOrganizationSwitcher";

/**
 * The selected organization *is* the app identity here — this replaces the
 * generic product logo/name at the top of the sidebar (Slack/Notion/Linear
 * convention: the workspace switcher lives where a static logo would
 * otherwise sit, since which org you're in matters more than the product name).
 */
export function SidebarOrganizationSwitcher({ collapsed }: { collapsed: boolean }) {
  const { orgs, loading, selected, selectedOrg, canManageOrganizations, onPick, onManage } =
    useOrganizationSwitcher();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex items-center gap-2.5 rounded-lg border border-transparent py-2 text-left transition-colors",
            "hover:border-stone-700 hover:bg-stone-800",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-stone-900",
            "data-[state=open]:border-stone-700 data-[state=open]:bg-stone-800",
            collapsed ? "w-auto justify-center px-1.5" : "w-full min-w-0 px-2",
          )}
          disabled={loading}
          aria-label="Choose organization"
          title={selectedOrg?.name ?? "Select organization"}
        >
          {loading ? (
            <Skeleton className="size-9 shrink-0 rounded-lg" />
          ) : (
            <OrgTile org={selectedOrg ?? null} size="md" />
          )}
          {!collapsed ? (
            <>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-stone-100">
                {selectedOrg ? selectedOrg.name : "Select organization"}
              </span>
              {!loading ? (
                <ChevronsUpDown className="size-3.5 shrink-0 text-stone-500" aria-hidden />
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
          canManageOrganizations={canManageOrganizations}
          onManage={onManage}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
