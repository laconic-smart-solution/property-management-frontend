import { type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ANALYTICS_TABS } from "../shared/lib/analytics.constants";
import { AnalyticsFiltersScope } from "./AnalyticsFiltersScope";

export type { AnalyticsFilterState } from "./AnalyticsFiltersScope";
export { useAnalyticsFilters } from "./AnalyticsFiltersScope";

type AnalyticsShellProps = {
  children: ReactNode;
};

export function AnalyticsShell({ children }: AnalyticsShellProps) {
  const { pathname } = useLocation();
  const showDateRangeBar = !pathname.includes("/room-availability");

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-sm text-stone-500">Analytics</p>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Analytics & Reporting
        </h1>
      </div>

      <div className="border-b border-stone-200">
        <div className="flex flex-wrap items-end gap-6">
          {ANALYTICS_TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `pb-3 text-sm font-medium transition-colors ${
                  isActive
                    ? "border-b-2 border-[#E7AE59] text-stone-900"
                    : "text-stone-400 hover:text-stone-600"
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </div>
      </div>

      <AnalyticsFiltersScope showDateRangeBar={showDateRangeBar}>
        {children}
      </AnalyticsFiltersScope>
    </div>
  );
}
