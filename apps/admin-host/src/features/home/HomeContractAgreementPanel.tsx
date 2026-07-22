import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { ModulePageShell } from "@/features/home/ModulePageShell";
import { ContractsListPage } from "@contract-agreement/pages/ContractsListPage";

export function HomeContractAgreementPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  return (
    <ModulePageShell summary={summary}>
      <ContractsListPage />
    </ModulePageShell>
  );
}
