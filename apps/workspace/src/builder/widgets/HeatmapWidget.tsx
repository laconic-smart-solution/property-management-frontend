import { useState } from "react";
import type { HeatmapData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

function cellColor(value: number) {
  // 0-100 intensity -> stone-to-green ramp, matching the occupancy-rate theme.
  const clamped = Math.max(0, Math.min(100, value));
  const lightness = 92 - (clamped / 100) * 52;
  return `hsl(142, 45%, ${lightness}%)`;
}

export default function HeatmapWidget({ label, data }: { label: string; data: HeatmapData }) {
  const rows = data.rows ?? [];
  const cols = data.cols ?? [];
  const values = data.values ?? [];
  const [selected, setSelected] = useState<{ row: number; col: number } | null>(null);

  const realValues = values.flat().filter((v): v is number => v != null);
  const avg = realValues.length > 0 ? Math.round(realValues.reduce((sum, v) => sum + v, 0) / realValues.length) : 0;
  const selectedValue = selected ? (values[selected.row]?.[selected.col] ?? null) : null;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-1 flex items-start justify-between gap-2">
        <WidgetLabel>{label}</WidgetLabel>
        <span className="shrink-0 text-[11px] font-medium text-muted-foreground">{avg}% avg</span>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto">
        <div className="flex flex-col gap-0.5 text-[10px]">
          <div className="flex items-center gap-0.5">
            <div className="w-14 shrink-0" />
            {cols.map((col) => (
              <div key={col} className="w-14 shrink-0 truncate text-center text-muted-foreground">
                {col}
              </div>
            ))}
          </div>
          {rows.map((row, i) => (
            <div key={row} className="flex items-center gap-0.5">
              <div className="w-14 shrink-0 truncate text-muted-foreground">{row}</div>
              {cols.map((_, j) => {
                const value = values[i]?.[j] ?? null;
                const isSelected = selected?.row === i && selected?.col === j;

                if (value == null) {
                  return (
                    <div
                      key={j}
                      className="flex size-14 shrink-0 items-center justify-center rounded bg-muted/50 text-muted-foreground/40"
                    >
                      —
                    </div>
                  );
                }

                return (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setSelected({ row: i, col: j })}
                    className={`flex size-14 shrink-0 cursor-pointer items-center justify-center rounded text-foreground transition-shadow ${
                      isSelected ? "ring-2 ring-foreground ring-inset" : ""
                    }`}
                    style={{ background: cellColor(value) }}
                    aria-pressed={isSelected}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex shrink-0 items-center justify-between gap-2 text-[10px]">
        <span className="min-w-0 truncate text-muted-foreground">
          {selected && selectedValue != null ? (
            <>
              <span className="text-foreground">{cols[selected.col]}</span> · {rows[selected.row]} —{" "}
              <span className="font-semibold text-foreground">{selectedValue}%</span> occupied
            </>
          ) : (
            "Select a cell for details"
          )}
        </span>
        <div className="flex shrink-0 items-center gap-1 text-muted-foreground">
          <span>Low</span>
          <div
            className="h-2 w-10 rounded-full"
            style={{ background: "linear-gradient(to right, hsl(142,45%,92%), hsl(142,45%,40%))" }}
          />
          <span>High</span>
        </div>
      </div>
    </div>
  );
}
