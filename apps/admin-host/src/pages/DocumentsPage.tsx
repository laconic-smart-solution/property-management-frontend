import { useAuthStore } from "@repo/auth-ui";
import { PageHeader } from "@/components/shell/PageHeader";
import { DocumentTypesManageDialog } from "@property-management/features/document-types/components/DocumentTypesManageDialog";
import { AdminStructuredDocumentsExplorer } from "@/features/documents/AdminStructuredDocumentsExplorer";

export function DocumentsPage() {
  const uploadedBy = useAuthStore(
    (s) => s.user?.name?.trim() || s.user?.email?.trim() || "",
  );

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Document Management" }]}
        title="Document Management"
        description="Pick a business area, open a record that has files, then use the same document workspace as on each detail screen."
      />
      <AdminStructuredDocumentsExplorer
        uploadedBy={uploadedBy}
        documentTypeManageDialog={({ open, onOpenChange }) => (
          <DocumentTypesManageDialog open={open} onOpenChange={onOpenChange} />
        )}
      />
    </div>
  );
}
