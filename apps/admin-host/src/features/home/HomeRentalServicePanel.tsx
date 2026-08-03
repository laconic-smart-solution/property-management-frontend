import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { ModulePageShell } from "@/features/home/ModulePageShell";
import { RentalContractsListPage } from "@rental-service/pages/RentalContractsListPage";

export function HomeRentalServicePanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  return (
    <ModulePageShell summary={summary}>
      <RentalContractsListPage />
    </ModulePageShell>
  );
}
