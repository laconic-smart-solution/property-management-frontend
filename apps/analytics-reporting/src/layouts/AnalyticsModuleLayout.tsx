import { Outlet } from "react-router-dom";
import { AnalyticsShell } from "../components/AnalyticsShell";

export function AnalyticsModuleLayout() {
  return (
    <AnalyticsShell>
      <Outlet />
    </AnalyticsShell>
  );
}
