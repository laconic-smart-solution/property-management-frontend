import type { RangeFilter } from "../lib/dateRangeFilter";

export function RangeSelect({ value, onChange }: { value: RangeFilter; onChange: (range: RangeFilter) => void }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as RangeFilter)}
      className="h-5 shrink-0 cursor-pointer rounded-md border border-border bg-card px-1 text-[10px] font-medium text-foreground"
      aria-label="Date range"
    >
      <option value="weekly">Weekly</option>
      <option value="monthly">Monthly</option>
      <option value="yearly">Yearly</option>
      <option value="custom">Custom</option>
    </select>
  );
}

export function CustomRangeInputs({
  value,
  onChange,
}: {
  value: { from: string; to: string };
  onChange: (value: { from: string; to: string }) => void;
}) {
  return (
    <div className="mb-1 flex shrink-0 items-center gap-1">
      <input
        type="date"
        value={value.from}
        max={value.to}
        onChange={(e) => onChange({ ...value, from: e.target.value })}
        className="h-5 min-w-0 flex-1 rounded-md border border-border bg-card px-1 text-[10px] text-foreground"
        aria-label="From date"
      />
      <span className="text-[10px] text-muted-foreground">to</span>
      <input
        type="date"
        value={value.to}
        min={value.from}
        onChange={(e) => onChange({ ...value, to: e.target.value })}
        className="h-5 min-w-0 flex-1 rounded-md border border-border bg-card px-1 text-[10px] text-foreground"
        aria-label="To date"
      />
    </div>
  );
}
