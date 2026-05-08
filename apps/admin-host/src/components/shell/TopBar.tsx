import { Button } from "@repo/ui";
import { Menu } from "lucide-react";
import { HeaderHistoryNavigation } from "@/components/shell/HeaderHistoryNavigation";
import { GlobalSearchCombobox } from "@/components/shell/GlobalSearchCombobox";
import { UserProfileMenu } from "@/components/shell/UserProfileMenu";

export function TopBar({
  onSidebarToggle,
  sidebarCollapsed,
}: {
  onSidebarToggle: () => void;
  sidebarCollapsed: boolean;
}) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card px-2 shadow-sm sm:gap-3 sm:px-4">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-9 shrink-0 text-foreground hover:bg-muted"
        aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-expanded={!sidebarCollapsed}
        aria-controls="admin-app-sidebar"
        onClick={() => onSidebarToggle()}
      >
        <Menu className="size-5" aria-hidden strokeWidth={2} />
      </Button>

      <HeaderHistoryNavigation />

      <div className="flex-1 md:hidden" aria-hidden />

      <div className="hidden min-w-0 flex-1 justify-center px-4 md:flex">
        <div className="w-full max-w-xl">
          <GlobalSearchCombobox />
        </div>
      </div>

      <div className="flex shrink-0 items-center">
        <UserProfileMenu />
      </div>
    </header>
  );
}
