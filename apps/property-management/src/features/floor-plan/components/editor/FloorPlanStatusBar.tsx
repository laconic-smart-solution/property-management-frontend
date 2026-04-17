export type FloorPlanStatusBarProps = {
  blocksCount: number;
  savedUnitGroups: number;
  unsavedBlocks: number;
  hasOverlaps: boolean;
  overlapCount: number;
};

export function FloorPlanStatusBar({
  blocksCount,
  savedUnitGroups,
  unsavedBlocks,
  hasOverlaps,
  overlapCount,
}: FloorPlanStatusBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-2">
      <div className="flex flex-wrap items-center gap-4 text-xs text-stone-500">
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-stone-300" />
          {blocksCount} blocks
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-teal-500" />
          {savedUnitGroups} saved
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-stone-400" />
          {unsavedBlocks} unsaved
        </span>
        {hasOverlaps && (
          <span className="flex items-center gap-1.5 font-medium text-red-600">
            <span className="size-1.5 rounded-full bg-red-500" />
            {overlapCount} overlaps
          </span>
        )}
      </div>

      {/* <div className="ml-auto flex flex-wrap items-center gap-3">
        <span className="text-[10px] text-stone-400">
          Shortcuts:{" "}
          <kbd className="rounded border border-stone-200 bg-stone-50 px-1 py-0.5 font-mono text-[10px]">
            ⌘S
          </kbd>{" "}
          /{" "}
          <kbd className="rounded border border-stone-200 bg-stone-50 px-1 py-0.5 font-mono text-[10px]">
            Ctrl+S
          </kbd>{" "}
          save unit ·{" "}
          <kbd className="rounded border border-stone-200 bg-stone-50 px-1 py-0.5 font-mono text-[10px]">
            R
          </kbd>{" "}
          draw ·{" "}
          <kbd className="rounded border border-stone-200 bg-stone-50 px-1 py-0.5 font-mono text-[10px]">
            V
          </kbd>{" "}
          select mode · drag to move ·{" "}
          <kbd className="rounded border border-stone-200 bg-stone-50 px-1 py-0.5 font-mono text-[10px]">
            Del
          </kbd>{" "}
          remove ·{" "}
          <kbd className="rounded border border-stone-200 bg-stone-50 px-1 py-0.5 font-mono text-[10px]">
            Ctrl+Z
          </kbd>{" "}
          undo ·{" "}
          <kbd className="rounded border border-stone-200 bg-stone-50 px-1 py-0.5 font-mono text-[10px]">
            O
          </kbd>{" "}
          rotate
        </span>
      </div> */}
    </div>
  );
}
