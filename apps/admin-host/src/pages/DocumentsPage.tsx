import { DocumentManager } from "@repo/document-manager";
import { useAuthStore } from "@repo/auth-ui";
import { PageHeader } from "@/components/shell/PageHeader";

const ADMIN_DOCUMENTS_ENTITY_TYPE = "OTHER" as const;
const ADMIN_DOCUMENTS_ENTITY_ID = 0;

export function DocumentsPage() {
  const uploadedBy = useAuthStore(
    (s) => s.user?.name?.trim() || s.user?.email?.trim() || "",
  );

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Document Management" }]}
        title="Document Management"
        description="Upload and manage general admin documents."
      />
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <DocumentManager
          entityType={ADMIN_DOCUMENTS_ENTITY_TYPE}
          entityId={ADMIN_DOCUMENTS_ENTITY_ID}
          title="Documents"
          uploadedBy={uploadedBy}
          paginationPageParam="docPage"
          paginationPageSizeParam="docPageSize"
        />
      </div>
    </div>
  );
}
