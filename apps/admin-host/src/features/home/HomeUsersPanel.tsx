import { CustomerListPage } from "@tenant-management/pages/CustomerListPage";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { ModulePageShell } from "@/features/home/ModulePageShell";

/**
 * Home → Users tab: full tenant-management users module (list + create/add dialogs).
 */
export function HomeUsersPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  return (
    <ModulePageShell summary={summary}>
      <CustomerListPage />
    </ModulePageShell>
  );
}
