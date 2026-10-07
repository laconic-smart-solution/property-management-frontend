import { createContext, useContext, useState, type ReactNode } from "react";
import { DateRangeSelector } from "./DateRangeSelector";
import { getAnalyticsPresetRange } from "../shared/lib/analytics-date-range";

export type AnalyticsFilterState = {
  activePreset: string;
  startDate: string;
  endDate: string;
  compareMode: boolean;
};

const AnalyticsFiltersContext = createContext<AnalyticsFilterState | null>(null);

export function AnalyticsFiltersScope({
  children,
  showDateRangeBar = true,
}: {
  children: ReactNode;
  showDateRangeBar?: boolean;
}) {
  const initialRange = getAnalyticsPresetRange("30 days");

  const [filters, setFilters] = useState<AnalyticsFilterState>({
    activePreset: "30 days",
    startDate: initialRange.startDate,
    endDate: initialRange.endDate,
    compareMode: true,
  });

  return (
    <div className="space-y-4">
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

      <AnalyticsFiltersContext.Provider value={filters}>
        {children}
      </AnalyticsFiltersContext.Provider>
    </div>
  );
}

export function useAnalyticsFilters() {
  const context = useContext(AnalyticsFiltersContext);
  if (!context) {
    throw new Error(
      "useAnalyticsFilters must be used inside AnalyticsShell or AnalyticsFiltersScope",
    );
  }
  return context;
}
