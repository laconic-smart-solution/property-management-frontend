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
      <FrmTemplateListPanel />
    </ModulePageShell>
  );
}
