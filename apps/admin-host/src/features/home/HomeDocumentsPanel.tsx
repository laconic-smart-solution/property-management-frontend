import { useAuthStore } from "@repo/auth-ui";
import { AdminStructuredDocumentsExplorer } from "@/features/documents/AdminStructuredDocumentsExplorer";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { ModulePageShell } from "@/features/home/ModulePageShell";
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
    <ModulePageShell summary={summary}>
      <AdminStructuredDocumentsExplorer
        uploadedBy={uploadedBy}
        documentTypeManageDialog={({ open, onOpenChange }) => (
          <DocumentTypesManageDialog open={open} onOpenChange={onOpenChange} />
        )}
      />
    </ModulePageShell>
  );
}
