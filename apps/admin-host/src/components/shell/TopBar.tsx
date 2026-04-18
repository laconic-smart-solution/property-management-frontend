import { GlobalSearchCombobox } from "@/components/shell/GlobalSearchCombobox";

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
        <GlobalSearchCombobox />
      </div>
    </header>
  );
}
