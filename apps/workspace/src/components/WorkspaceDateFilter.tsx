import { Input, Tabs, TabsList, TabsTrigger } from "@repo/ui";
import {
  buildWorkspaceDateRange,
  WORKSPACE_DATE_PRESET_OPTIONS,
  type WorkspaceDatePreset,
  type WorkspaceDateRange,
} from "@workspace/shared/lib/workspace-date-range";

const TODAY = new Date().toISOString().slice(0, 10);

export function WorkspaceDateFilter({
  value,
  onChange,
}: {
  value: WorkspaceDateRange;
  onChange: (range: WorkspaceDateRange) => void;
}) {
  function handlePresetChange(preset: string) {
    onChange(
      preset === "custom"
        ? { ...value, preset: "custom" }
        : buildWorkspaceDateRange(preset as WorkspaceDatePreset),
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
          {WORKSPACE_DATE_PRESET_OPTIONS.map((option) => (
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
