import { Link } from "react-router-dom";
import { GlobalSearchCombobox } from "@/components/shell/GlobalSearchCombobox";
import { ModulesNavMenu } from "@/components/shell/ModulesNavMenu";
import { OrganizationTopBarSwitcher } from "@/components/shell/OrganizationTopBarSwitcher";
import { UserProfileMenu } from "@/components/shell/UserProfileMenu";

/**
 * Full-width admin chrome after sidebar removal.
 * Zones: identity | search | workspace controls.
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
            aria-label="HIVIC Admin home"
          >
            <img
              src="/hivic-emblem.png"
              alt="HIVIC logo"
              className="size-8.5 object-contain drop-shadow-sm transition-transform group-hover:scale-105"
            />
            <img
              src="/hivic-wordmark.png"
              alt="HIVIC"
              className="h-5 w-auto object-contain dark:hidden"
            />
            <img
              src="/hivic-wordmark-dark.png"
              alt="HIVIC"
              className="hidden h-5 w-auto object-contain dark:block"
            />
            <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              Admin
            </span>
          </Link>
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
