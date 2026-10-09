import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { ModulePageShell } from "@/features/home/ModulePageShell";
import { HoldingDepositListPage } from "@contract-agreement/pages/HoldingDepositListPage";

export function HomeHoldingDepositPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  return (
    <ModulePageShell summary={summary}>
      <HoldingDepositListPage />
    </ModulePageShell>
  );
}
