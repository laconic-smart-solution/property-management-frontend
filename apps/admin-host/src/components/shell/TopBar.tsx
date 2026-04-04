import { Bell, Search } from "lucide-react";
import { UserMenu } from "@/components/shell/UserMenu";

export function TopBar() {
  return (
    <header className="flex h-14 items-center gap-4 border-b border-border bg-card px-4 shadow-sm">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
          P
        </div>
        <span className="hidden font-semibold text-foreground sm:inline">
          PropManager
        </span>
      </div>
      <div className="hidden max-w-xl flex-1 px-4 md:block">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            placeholder="Global search (placeholder)"
            className="h-9 w-full rounded-md border border-input bg-muted pl-9 pr-3 text-sm text-foreground outline-none transition-shadow focus:border-primary focus:ring-2 focus:ring-primary/25"
            readOnly
            aria-readonly="true"
          />
        </div>
      </div>
      <div className="flex flex-shrink-0 items-center gap-2">
        <button
          type="button"
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-muted-foreground shadow-sm hover:bg-muted"
          aria-label="Notifications"
        >
          <Bell className="size-4" />
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
            3
          </span>
        </button>
        <UserMenu />
      </div>
    </header>
  );
}
