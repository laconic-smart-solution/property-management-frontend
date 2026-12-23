import { Button, ThemeMenu } from "@repo/ui";
import { Menu } from "lucide-react";
import { AdminBreadcrumbs } from "@/components/shell/AdminBreadcrumbs";
import { GlobalSearchCombobox } from "@/components/shell/GlobalSearchCombobox";
import { QuickCreateMenu } from "@/components/shell/QuickCreateMenu";
import { UserProfileMenu } from "@/components/shell/UserProfileMenu";

export function TopBar({
  onDesktopSidebarToggle,
  onMobileDrawerToggle,
  sidebarCollapsed,
  hideSidebarToggle,
}: {
  onDesktopSidebarToggle: () => void;
  onMobileDrawerToggle: () => void;
  sidebarCollapsed: boolean;
  hideSidebarToggle?: boolean;
}) {
  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-border/80 bg-card/95 backdrop-blur supports-backdrop-filter:bg-card/85">
      <div className="flex h-16 w-full items-center gap-2.5 px-3 sm:gap-3 sm:px-5">
        {hideSidebarToggle ? null : (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 shrink-0 text-foreground hover:bg-muted lg:hidden"
              aria-label="Open navigation menu"
              onClick={onMobileDrawerToggle}
            >
              <Menu className="size-5" aria-hidden strokeWidth={2} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="hidden size-9 shrink-0 text-foreground hover:bg-muted lg:inline-flex"
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!sidebarCollapsed}
              aria-controls="admin-app-sidebar"
              onClick={onDesktopSidebarToggle}
            >
              <Menu className="size-5" aria-hidden strokeWidth={2} />
            </Button>
          </>
        )}

        {/* Dynamic Breadcrumbs + Back */}
        <AdminBreadcrumbs className="min-w-0 flex-1 lg:max-w-md lg:flex-none" />

        {/* Command / Global Search */}
        <div className="mx-auto hidden min-w-0 max-w-md flex-1 md:block">
          <GlobalSearchCombobox />
        </div>

        {/* Right utility cluster */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="md:hidden">
            <GlobalSearchCombobox compact />
          </div>

          <QuickCreateMenu />

          <ThemeMenu />

          <div
            className="hidden h-6 w-px shrink-0 bg-border sm:block"
            aria-hidden
          />

          <UserProfileMenu />
        </div>
      </div>
    </header>
  );
}
