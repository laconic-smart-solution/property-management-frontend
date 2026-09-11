import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { Menu } from "lucide-react";
import { GlobalSearchCombobox } from "@/components/shell/GlobalSearchCombobox";
import { OrganizationTopBarSwitcher } from "@/components/shell/OrganizationTopBarSwitcher";
import { UserProfileMenu } from "@/components/shell/UserProfileMenu";

export function TopBar({
  onSidebarToggle,
  sidebarCollapsed,
  hideSidebarToggle,
}: {
  onSidebarToggle: () => void;
  sidebarCollapsed: boolean;
  hideSidebarToggle?: boolean;
}) {
  return (
    <header className="sticky top-0 z-40 shrink-0 border-b border-border/80 bg-card/95 backdrop-blur supports-backdrop-filter:bg-card/80">
      <div className="flex h-16 w-full items-center gap-3 px-4 sm:gap-4 sm:px-6">
        {hideSidebarToggle ? null : (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 shrink-0 text-foreground hover:bg-muted"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!sidebarCollapsed}
            aria-controls="admin-app-sidebar"
            onClick={onSidebarToggle}
          >
            <Menu className="size-5" aria-hidden strokeWidth={2} />
          </Button>
        )}

        <Link
          to="/home"
          className="hidden shrink-0 rounded-lg text-sm font-semibold tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:inline"
        >
          Home
        </Link>

        <div className="mx-auto hidden min-w-0 max-w-2xl flex-1 md:block">
          <GlobalSearchCombobox />
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="md:hidden">
            <GlobalSearchCombobox compact />
          </div>

          <div className="hidden h-6 w-px shrink-0 bg-border sm:block" aria-hidden />

          <OrganizationTopBarSwitcher />

          <div className="hidden h-6 w-px shrink-0 bg-border sm:block" aria-hidden />

          <UserProfileMenu />
        </div>
      </div>
    </header>
  );
}
