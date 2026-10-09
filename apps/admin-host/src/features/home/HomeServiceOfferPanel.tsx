import { ServiceOfferListPage } from "@service-offer/pages/ServiceOfferListPage";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { ModulePageShell } from "@/features/home/ModulePageShell";

export function HomeServiceOfferPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  return (
    <ModulePageShell summary={summary}>
      <ServiceOfferListPage />
    </ModulePageShell>
  );
}
