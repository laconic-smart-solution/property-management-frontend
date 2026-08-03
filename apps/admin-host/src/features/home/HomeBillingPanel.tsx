import { BillingInvoicesPage } from "@/pages/BillingInvoicesPage";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { ModulePageShell } from "@/features/home/ModulePageShell";

export function HomeBillingPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  return (
    <ModulePageShell summary={summary}>
      <BillingInvoicesPage />
    </ModulePageShell>
  );
}
