import type { ReactNode } from "react";
import { cn } from "@repo/ui";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { HomeMetricCards } from "@/features/home/HomeMetricCards";

export function ModulePageShell({
  summary,
  children,
  className,
}: {
  summary?: HomeModuleSummary;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "space-y-5 rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6",
        className,
      )}
    >
      {summary ? <HomeMetricCards metrics={summary.metrics} /> : null}
      {children}
    </div>
  );
}
