import { RoleListPage } from "@role-and-permission/pages/RoleListPage";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { ModulePageShell } from "@/features/home/ModulePageShell";

export function HomeAccessControlPanel({
  summary,
}: {
  summary?: HomeModuleSummary;
}) {
  return (
    <ModulePageShell summary={summary}>
      <RoleListPage />
    </ModulePageShell>
  );
}
