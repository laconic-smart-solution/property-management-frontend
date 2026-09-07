import { Input, Tabs, TabsList, TabsTrigger } from "@repo/ui";
import {
  buildDashboardDateRange,
  DASHBOARD_DATE_PRESET_OPTIONS,
  type DashboardDatePreset,
  type DashboardDateRange,
} from "@dashboard/shared/lib/dashboard-date-range";

const TODAY = new Date().toISOString().slice(0, 10);

export function DashboardDateFilter({
  value,
  onChange,
}: {
  value: DashboardDateRange;
  onChange: (range: DashboardDateRange) => void;
}) {
  function handlePresetChange(preset: string) {
    onChange(
      preset === "custom"
        ? { ...value, preset: "custom" }
        : buildDashboardDateRange(preset as DashboardDatePreset),
    );
  }

  function handleFromChange(from: string) {
    if (!from) return;
    onChange({ preset: "custom", from, to: value.to < from ? from : value.to });
  }

  function handleToChange(to: string) {
    if (!to) return;
    onChange({ preset: "custom", to, from: value.from > to ? to : value.from });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Tabs value={value.preset} onValueChange={handlePresetChange}>
        <TabsList>
          {DASHBOARD_DATE_PRESET_OPTIONS.map((option) => (
            <TabsTrigger key={option.value} value={option.value}>
              {option.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {value.preset === "custom" ? (
        <div className="flex items-center gap-1.5">
          <Input
            type="date"
            aria-label="Custom range start date"
            value={value.from}
            max={value.to || TODAY}
            onChange={(e) => handleFromChange(e.target.value)}
            className="h-9 w-[150px]"
          />
          <span className="text-xs text-stone-400">to</span>
          <Input
            type="date"
            aria-label="Custom range end date"
            value={value.to}
            min={value.from}
            max={TODAY}
            onChange={(e) => handleToChange(e.target.value)}
            className="h-9 w-[150px]"
          />
        </div>
      ) : null}
    </div>
  );
}
