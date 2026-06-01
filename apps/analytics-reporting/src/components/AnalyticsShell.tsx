import { createContext, useContext, useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { DateRangeSelector } from "./DateRangeSelector";
import { ANALYTICS_TABS } from "../shared/lib/analytics.constants";
import { getAnalyticsPresetRange } from "../shared/lib/analytics-date-range";

export type AnalyticsFilterState = {
  activePreset: string;
  startDate: string;
  endDate: string;
  compareMode: boolean;
};

type AnalyticsShellProps = {
  children: ReactNode;
};

const AnalyticsFiltersContext = createContext<AnalyticsFilterState | null>(null);

export function AnalyticsShell({ children }: AnalyticsShellProps) {
  const { pathname } = useLocation();
  const showDateRangeBar = !pathname.includes("/room-availability");

  const initialRange = getAnalyticsPresetRange("30 days");

  const [filters, setFilters] = useState<AnalyticsFilterState>({
    activePreset: "30 days",
    startDate: initialRange.startDate,
    endDate: initialRange.endDate,
    compareMode: true,
  });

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

      {showDateRangeBar ? (
        <div className="sticky top-0 z-10 bg-stone-50/95 py-2 backdrop-blur-sm">
          <DateRangeSelector
            activePreset={filters.activePreset}
            startDate={filters.startDate}
            endDate={filters.endDate}
            compareMode={filters.compareMode}
            onPresetChange={(preset) => {
              const range = getAnalyticsPresetRange(preset);
              setFilters((prev) => ({
                ...prev,
                activePreset: preset,
                startDate: range.startDate,
                endDate: range.endDate,
              }));
            }}
            onStartDateChange={(startDate) =>
              setFilters((prev) => ({ ...prev, activePreset: "Custom", startDate }))
            }
            onEndDateChange={(endDate) =>
              setFilters((prev) => ({ ...prev, activePreset: "Custom", endDate }))
            }
            onToggleCompare={() =>
              setFilters((prev) => ({ ...prev, compareMode: !prev.compareMode }))
            }
          />
        </div>
      ) : null}

      <AnalyticsFiltersContext.Provider value={filters}>{children}</AnalyticsFiltersContext.Provider>
    </div>
  );
}

export function useAnalyticsFilters() {
  const context = useContext(AnalyticsFiltersContext);
  if (!context) {
    throw new Error("useAnalyticsFilters must be used inside AnalyticsShell");
  }
  return context;
}
