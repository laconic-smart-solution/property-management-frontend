import { CustomerListPage } from "@tenant-management/pages/CustomerListPage";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { formatHomeMetricValue } from "@/features/home/home-module-summary.map";

/**
 * Home → Users tab: full tenant-management users module (list + create/add dialogs).
 */
export function HomeUsersPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  return (
    <div className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
      {summary && summary.metrics.length > 0 ? (
        <dl className="grid gap-3 sm:grid-cols-3">
          {summary.metrics.map((metric) => (
            <div
              key={metric.key}
              className="rounded-lg border border-border/80 bg-muted/30 px-3 py-2.5"
            >
              <dt className="text-xs font-medium text-muted-foreground">
                {metric.label}
              </dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                {formatHomeMetricValue(metric)}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      <CustomerListPage />
    </div>
  );
}
