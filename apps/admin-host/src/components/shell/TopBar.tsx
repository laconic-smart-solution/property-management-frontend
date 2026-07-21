import { Link } from "react-router-dom";
import { HeaderHistoryNavigation } from "@/components/shell/HeaderHistoryNavigation";
import { GlobalSearchCombobox } from "@/components/shell/GlobalSearchCombobox";
import { ModulesNavMenu } from "@/components/shell/ModulesNavMenu";
import { OrganizationTopBarSwitcher } from "@/components/shell/OrganizationTopBarSwitcher";
import { UserProfileMenu } from "@/components/shell/UserProfileMenu";

/**
 * Full-width admin chrome after sidebar removal.
 * Zones: identity + history | search | workspace controls.
 */
export function TopBar() {
  return (
    <header className="sticky top-0 z-40 shrink-0 border-b border-border/80 bg-card/95 backdrop-blur supports-backdrop-filter:bg-card/80">
      <div className="flex h-16 w-full items-center gap-3 px-4 sm:gap-4 sm:px-6">
        {/* Identity */}
        <div className="flex min-w-0 shrink-0 items-center gap-3">
          <Link
            to="/home"
            className="group flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            aria-label="Ai PMS home"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-sm font-bold tracking-tight text-primary-foreground shadow-sm transition-transform group-hover:scale-[1.03]">
              P
            </span>
            <span className="hidden flex-col leading-none lg:flex">
              <span className="text-sm font-semibold tracking-tight text-foreground">
                Ai PMS
              </span>
              <span className="mt-0.5 text-[11px] font-medium text-muted-foreground">
                Admin
              </span>
            </span>
          </Link>

          <div
            className="hidden h-6 w-px shrink-0 bg-border sm:block"
            aria-hidden
          />

          <HeaderHistoryNavigation />
        </div>

        {/* Search — primary wayfinding */}
        <div className="mx-auto hidden min-w-0 max-w-2xl flex-1 md:block">
          <GlobalSearchCombobox />
        </div>

        {/* Workspace controls */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="md:hidden">
            <GlobalSearchCombobox compact />
          </div>

          <div
            className="hidden h-6 w-px shrink-0 bg-border sm:block"
            aria-hidden
          />

          <OrganizationTopBarSwitcher />
          <ModulesNavMenu />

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
