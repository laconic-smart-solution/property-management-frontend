import { Checkbox, Slider } from "@repo/ui";
import type { PointerEvent } from "react";
import { Copy, Hand, MousePointer2, RotateCw, Square } from "lucide-react";
import { cn } from "@property-management/lib/cn";
import type { BlockData, EditorTool } from "../../floor-plan.types";

export type FloorPlanToolbarProps = {
  tool: EditorTool;
  onToolChange: (t: EditorTool) => void;
  selectedBlock: BlockData | null;
  snap: boolean;
  onSnapChange: (v: boolean) => void;
  cursorM: { x: number; y: number };
  rotationSliderDeg: number;
  onRotationSliderPointerDown: () => void;
  onRotationSliderPointerUp: () => void;
  onRotationSliderPointerLeave: (e: PointerEvent) => void;
  onRotationChange: (deg: number) => void;
  onDuplicate: () => void;
};

export function FloorPlanToolbar({
  tool,
  onToolChange,
  selectedBlock,
  snap,
  onSnapChange,
  cursorM,
  rotationSliderDeg,
  onRotationSliderPointerDown,
  onRotationSliderPointerUp,
  onRotationSliderPointerLeave,
  onRotationChange,
  onDuplicate,
}: FloorPlanToolbarProps) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-white p-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1">
          <button
            type="button"
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all",
              tool === "select"
                ? "bg-[#E7AE59] text-white shadow-sm"
                : "text-stone-600 hover:bg-stone-200 hover:text-stone-900",
            )}
            onClick={() => onToolChange("select")}
            title="Select and edit unit data. Dragging is disabled in this mode."
          >
            <MousePointer2 className="size-3.5" />
            Select
          </button>
          <button
            type="button"
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all",
              tool === "move"
                ? "bg-[#E7AE59] text-white shadow-sm"
                : "text-stone-600 hover:bg-stone-200 hover:text-stone-900",
            )}
            onClick={() => onToolChange("move")}
            title="Move selected block(s) by dragging."
          >
            <Hand className="size-3.5" />
            Move
          </button>
          <button
            type="button"
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all",
              tool === "draw"
                ? "bg-[#E7AE59] text-white shadow-sm"
                : "text-stone-600 hover:bg-stone-200 hover:text-stone-900",
            )}
            onClick={() => onToolChange("draw")}
          >
            <Square className="size-3.5" />
            Draw
          </button>
        </div>

        <div className="h-6 w-px bg-stone-200" />

        <div className="flex min-w-[10rem] max-w-[15rem] items-center gap-2">
          <RotateCw className="size-3.5 shrink-0 text-stone-500" aria-hidden />
          <div
            className="flex min-w-0 flex-1 flex-col justify-center"
            onPointerDown={onRotationSliderPointerDown}
            onPointerUp={onRotationSliderPointerUp}
            onPointerLeave={onRotationSliderPointerLeave}
          >
            <Slider
              disabled={!selectedBlock}
              min={0}
              max={359}
              step={1}
              value={[rotationSliderDeg]}
              onValueChange={(v) => {
                const next = v[0];
                if (next === undefined) return;
                onRotationChange(next);
              }}
              className="py-1"
            />
          </div>
          <span className="w-8 shrink-0 tabular-nums text-[11px] text-stone-500">
            {selectedBlock ? `${rotationSliderDeg}°` : "—"}
          </span>
        </div>

        <div className="h-6 w-px bg-stone-200" />

        {/* <button
          type="button"
          disabled={!selectedBlock}
          className="flex items-center gap-1.5 rounded-md border border-stone-200 px-2.5 py-1.5 text-xs text-stone-600 transition-colors hover:bg-stone-50 hover:text-stone-900 disabled:opacity-40"
          onClick={onDuplicate}
        >
          <Copy className="size-3.5" />
          Duplicate
        </button> */}

        <div className="h-6 w-px bg-stone-200" />

        <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-600">
          <Checkbox
            checked={snap}
            onCheckedChange={(v) => onSnapChange(v === true)}
          />
          <span>Snap to grid</span>
        </label>

        <div className="ml-auto font-mono text-[11px] text-stone-400">
          {cursorM.x.toFixed(1)}m, {cursorM.y.toFixed(1)}m
        </div>
      </div>
    </div>
  );
}
