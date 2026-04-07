import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Clock, X } from "lucide-react";
import { Button, cn } from "@repo/ui";
import type { BlockData } from "@property-management/features/floor-plan/floor-plan.types";
import { STATUS_COLORS, UNIT_TYPE_COLORS, typeLabel } from "../constants";
import type { BookingRequest, UnitAvailability } from "../types";

function addDays(base: Date, n: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function formatDayChip(d: Date): { dow: string; day: string } {
  const dow = d.toLocaleDateString("en-GB", { weekday: "short" });
  const day = String(d.getDate());
  return { dow, day };
}

type Step = "detail" | "confirmed" | "pending";

export function UnitDetailContent({
  blocks,
  availability,
  locationLine,
  onClose,
  onBookUnit,
}: {
  blocks: BlockData[];
  availability: UnitAvailability | undefined;
  locationLine: string;
  onClose: () => void;
  onBookUnit: (b: BookingRequest) => void;
}) {
  const ud = blocks[0]?.unit_data;
  const [step, setStep] = useState<Step>("detail");
  const [ref] = useState(() => `BK-${Math.floor(1000 + Math.random() * 9000)}`);

  const [weekStart] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );
  const [dayIndex, setDayIndex] = useState(0);
  const selectedDate = weekDays[dayIndex] ?? weekDays[0];

  const [selectedSlots, setSelectedSlots] = useState<Set<string>>(new Set());

  if (!ud || !availability) {
    return (
      <p className="text-sm text-muted-foreground">No unit data available.</p>
    );
  }

  const typeColors = UNIT_TYPE_COLORS[ud.type];
  const sc = STATUS_COLORS[availability.status];
  const price = availability.price_per_hour;
  const slots = availability.available_slots;
  const dateIso = isoDate(selectedDate);

  const toggleSlot = (t: string) => {
    const slot = slots.find((s) => s.time === t);
    if (!slot?.available) return;
    setSelectedSlots((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  };

  const total = price * selectedSlots.size;
  const needApproval = availability.need_approval ?? false;

  const handleBook = () => {
    if (selectedSlots.size === 0) return;
    const booking: BookingRequest = {
      unit_id: availability.unit_id,
      date: dateIso,
      slots: [...selectedSlots].sort(),
      total_price: total,
    };
    onBookUnit(booking);
    setStep(needApproval ? "pending" : "confirmed");
  };

  const resetDetail = () => {
    setStep("detail");
    setSelectedSlots(new Set());
  };

  if (step === "confirmed") {
    return (
      <div className="flex flex-col items-center px-2 py-4 text-center">
        <button
          type="button"
          className="absolute right-2 top-2 rounded-md p-1 text-muted-foreground hover:bg-muted"
          aria-label="Close"
          onClick={() => {
            resetDetail();
            onClose();
          }}
        >
          <X className="size-4" />
        </button>
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-50">
          <Check className="size-7 text-teal-600" strokeWidth={2.5} />
        </div>
        <p className="mt-4 text-base font-medium">Booking confirmed</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {ud.name}
          <br />
          {selectedSlots.size} hour{selectedSlots.size !== 1 ? "s" : ""} · ฿ {total.toLocaleString()}
          <br />
          {selectedDate.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
          <br />
          Ref: {ref}
        </p>
        <Button className="mt-6 w-full" asChild>
          <Link to="/bookings">View my bookings</Link>
        </Button>
        <Button variant="outline" className="mt-2 w-full" type="button" onClick={onClose}>
          Back to floor map
        </Button>
      </div>
    );
  }

  if (step === "pending") {
    return (
      <div className="flex flex-col items-center px-2 py-4 text-center">
        <button
          type="button"
          className="absolute right-2 top-2 rounded-md p-1 text-muted-foreground hover:bg-muted"
          aria-label="Close"
          onClick={() => {
            resetDetail();
            onClose();
          }}
        >
          <X className="size-4" />
        </button>
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-50">
          <Clock className="size-7 text-orange-600" />
        </div>
        <p className="mt-4 text-base font-medium">Booking submitted</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Pending approval from property management. We&apos;ll notify you when it&apos;s confirmed.
        </p>
        <Button className="mt-6 w-full" asChild>
          <Link to="/bookings">View my bookings</Link>
        </Button>
        <Button variant="outline" className="mt-2 w-full" type="button" onClick={onClose}>
          Back to floor map
        </Button>
      </div>
    );
  }

  if (availability.status === "booked" || availability.status === "maintenance") {
    return (
      <div className="relative space-y-3 p-1">
        <button
          type="button"
          className="absolute right-0 top-0 rounded-md p-1 text-muted-foreground hover:bg-muted"
          aria-label="Close"
          onClick={onClose}
        >
          <X className="size-4" />
        </button>
        <p className="pr-8 text-sm font-medium">{ud.name}</p>
        <p className="text-xs text-muted-foreground">
          This unit is {availability.status === "booked" ? "fully booked" : "under maintenance"} for the selected period.
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex max-h-[min(80vh,520px)] flex-col gap-4 overflow-y-auto p-1 pt-6">
      <button
        type="button"
        className="absolute right-0 top-0 z-10 rounded-md p-1 text-muted-foreground hover:bg-muted"
        aria-label="Close"
        onClick={onClose}
      >
        <X className="size-4" />
      </button>

      <div className="h-24 w-full overflow-hidden rounded-lg bg-muted">
        {availability.images.length > 0 ? (
          <img src={availability.images[0]} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
            Space photo
          </div>
        )}
      </div>

      <div>
        <h3 className="text-[15px] font-medium leading-tight">{ud.name}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{locationLine}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span
            className="rounded-full px-2 py-0.5 text-[11px] font-medium"
            style={{ backgroundColor: typeColors.fill, color: typeColors.text }}
          >
            {typeLabel(ud.type)}
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
            style={{ backgroundColor: sc.bg, color: sc.text }}
          >
            <span className="size-1.5 rounded-full" style={{ backgroundColor: sc.dot }} />
            {sc.label}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg bg-muted/80 px-2 py-2 text-center">
          <p className="text-sm font-medium">{ud.capacity}</p>
          <p className="text-[10px] text-muted-foreground">Capacity</p>
        </div>
        <div className="rounded-lg bg-muted/80 px-2 py-2 text-center">
          <p className="text-sm font-medium">{Math.round(blocks.reduce((s, b) => s + b.width_m * b.length_m, 0))}</p>
          <p className="text-[10px] text-muted-foreground">sqm</p>
        </div>
        <div className="rounded-lg bg-muted/80 px-2 py-2 text-center">
          <p className="text-sm font-medium">{ud.code}</p>
          <p className="text-[10px] text-muted-foreground">Unit</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {availability.amenities.slice(0, 8).map((a) => (
          <span key={a} className="rounded-md bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
            {a}
          </span>
        ))}
      </div>

      <div>
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Pick a date</p>
        <div className="mt-2 flex gap-1 overflow-x-auto pb-1">
          {weekDays.map((d, i) => {
            const active = i === dayIndex;
            const { dow, day } = formatDayChip(d);
            return (
              <button
                key={d.toISOString()}
                type="button"
                onClick={() => {
                  setDayIndex(i);
                  setSelectedSlots(new Set());
                }}
                className={cn(
                  "flex min-w-[52px] shrink-0 flex-col items-center rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-border bg-card text-muted-foreground hover:bg-muted",
                )}
              >
                <span>{dow}</span>
                <span>{day}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Available times</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {slots.map((s) => {
            const sel = selectedSlots.has(s.time);
            const disabled = !s.available;
            return (
              <button
                key={s.time}
                type="button"
                disabled={disabled}
                onClick={() => toggleSlot(s.time)}
                className={cn(
                  "min-h-[36px] rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  disabled && "cursor-not-allowed opacity-50",
                  !disabled && !sel && "border-border bg-background hover:border-primary",
                  !disabled && sel && "border-primary bg-primary text-primary-foreground",
                )}
              >
                {s.time}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-border pt-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-lg font-semibold">฿ {total.toLocaleString()}</p>
            <p className="text-[11px] text-muted-foreground">฿ {price.toLocaleString()} / hr</p>
          </div>
          <p className="text-[11px] text-muted-foreground">{selectedSlots.size} hr selected</p>
        </div>
        <Button
          className="mt-3 w-full font-medium"
          disabled={selectedSlots.size === 0}
          type="button"
          onClick={handleBook}
        >
          {selectedSlots.size === 0
            ? "Select time to book"
            : `Book ${selectedSlots.size} hour${selectedSlots.size !== 1 ? "s" : ""} — ฿ ${total.toLocaleString()}`}
        </Button>
      </div>
    </div>
  );
}
