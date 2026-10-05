import { cn } from "@repo/ui";
import { AVAILABILITY_PLAN_STYLES } from "../room-availability-floor-plan/availability-plan-styles";
import type { FloorPlanRoom } from "./floor-plan-rooms";
import { unitDisplayName } from "./room-availability-display.utils";

type Props = {
  units: FloorPlanRoom[];
  selectedKey: string | null;
  onSelect: (room: FloorPlanRoom) => void;
  className?: string;
};

export function RoomAvailabilityUnitGrid({
  units,
  selectedKey,
  onSelect,
  className,
}: Props) {
  return (
    <div
      className={cn("grid content-start justify-start gap-3", className)}
      style={{
        gridTemplateColumns: "repeat(auto-fill, minmax(10.5rem, 10.5rem))",
      }}
    >
      {units.map((unit) => {
        const isFacility = Boolean(unit.isFacility || (!unit.bookable && !unit.rentable));
        const style =
          AVAILABILITY_PLAN_STYLES[isFacility ? "DISABLED" : unit.status] ?? AVAILABILITY_PLAN_STYLES.AVAILABLE;
        const selected = selectedKey === unit.key;
        const title = unitDisplayName(unit);
        return (
          <button
            key={unit.key}
            type="button"
            disabled={isFacility}
            onClick={() => {
              if (isFacility) return;
              onSelect(unit);
            }}
            className={cn(
              "flex h-[9.25rem] w-[10.5rem] flex-col rounded-xl border p-3 text-left shadow-none transition-shadow",
              isFacility ? "cursor-default opacity-60" : "hover:shadow-sm cursor-pointer",
              selected && "ring-2 ring-primary ring-offset-2",
            )}
            style={{
              background: style.fill,
              borderColor: selected ? undefined : style.stroke,
              color: style.text,
            }}
            aria-pressed={selected}
            aria-label={`${unit.code || title}, ${isFacility ? "Facility Area" : style.label}`}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="truncate text-sm font-semibold leading-tight">
                {unit.code || title}
              </span>
              <span className="mt-1 size-2 shrink-0 rounded-full" style={{ background: style.dot }} />
            </div>
            <p className="mt-1 line-clamp-2 text-xs leading-snug opacity-90">
              {isFacility ? "Facility Area" : title}
            </p>
            <span
              className="mt-auto inline-flex w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold"
              style={{ background: "color-mix(in srgb, currentColor 12%, transparent)" }}
            >
              {isFacility ? "Facility Area" : style.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
