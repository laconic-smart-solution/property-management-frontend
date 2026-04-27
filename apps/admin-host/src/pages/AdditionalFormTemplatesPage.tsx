import { PageHeader } from "@/components/shell/PageHeader";
import { FrmTemplateListPanel } from "@/features/additional-form-templates/FrmTemplateListPanel";

export function AdditionalFormTemplatesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Additional form templates" }]}
        title="Additional form templates"
        description="Create and maintain FRM templates used for contract additional forms and service offers."
      />
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <FrmTemplateListPanel />
      </div>
    </div>
  );
}
