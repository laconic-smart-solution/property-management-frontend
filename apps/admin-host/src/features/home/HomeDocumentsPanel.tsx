import { useAuthStore } from "@repo/auth-ui";
import { AdminStructuredDocumentsExplorer } from "@/features/documents/AdminStructuredDocumentsExplorer";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { formatHomeMetricValue } from "@/features/home/home-module-summary.map";
import { DocumentTypesManageDialog } from "@property-management/features/document-types/components/DocumentTypesManageDialog";

export function HomeDocumentsPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  const uploadedBy = useAuthStore(
    (s) => s.user?.name?.trim() || s.user?.email?.trim() || "",
  );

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

      <AdminStructuredDocumentsExplorer
        uploadedBy={uploadedBy}
        documentTypeManageDialog={({ open, onOpenChange }) => (
          <DocumentTypesManageDialog open={open} onOpenChange={onOpenChange} />
        )}
      />
    </div>
  );
}
