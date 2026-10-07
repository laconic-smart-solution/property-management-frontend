import { Skeleton } from "@repo/ui";

export function HomeModuleTabFallback() {
  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-5 shadow-sm">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-4 w-full max-w-md" />
      <Skeleton className="h-4 w-3/4 max-w-sm" />
    </div>
  );
}
