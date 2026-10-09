import { PageHeader } from "@/components/shell/PageHeader";
import { FrmTemplateListPanel } from "@/features/additional-form-templates/FrmTemplateListPanel";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { ModulePageShell } from "@/features/home/ModulePageShell";

export function HomeAdditionalFormsPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  return (
    <ModulePageShell summary={summary}>
      <PageHeader
        breadcrumbs={[{ label: "Additional form templates" }]}
        title="Additional form templates"
        description="Create and maintain FRM templates used for contract additional forms and services."
      />
      <FrmTemplateListPanel />
    </ModulePageShell>
  );
}
