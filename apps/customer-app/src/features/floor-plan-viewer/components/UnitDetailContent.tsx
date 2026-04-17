import { useEffect, useMemo, useState } from "react";
import { useForm, useFormState } from "react-hook-form";
import { X } from "lucide-react";
import { Button, Form, FormDateInput, Label, Slider } from "@repo/ui";
import type { BlockData } from "@property-management/features/floor-plan/floor-plan.types";
import { STATUS_COLORS, unitTypeLabel, unitTypeStyle } from "../constants";
import type { BookingRequest, UnitAvailability } from "../types";

function toMinutes(value: string | undefined): number | null {
  if (!value) return null;
  const [h, m] = value.split(":");
  const hours = Number(h);
  const minutes = Number(m);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  return hours * 60 + minutes;
}

function toHm(mins: number): string {
  const safe = Math.max(0, Math.min(mins, 23 * 60 + 59));
  const h = String(Math.floor(safe / 60)).padStart(2, "0");
  const m = String(safe % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function toAmPm(mins: number): string {
  const safe = Math.max(0, Math.min(mins, 23 * 60 + 59));
  const h24 = Math.floor(safe / 60);
  const minute = safe % 60;
  const isPm = h24 >= 12;
  let h12 = h24 % 12;
  if (h12 === 0) h12 = 12;
  const mm = String(minute).padStart(2, "0");
  return `${h12}:${mm} ${isPm ? "PM" : "AM"}`;
}

const ISO_DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

function parseLocalIsoDate(value: string): Date | null {
  const v = value.trim();
  if (!ISO_DATE_FORMAT.test(v)) return null;
  const [y, mo, d] = v.split("-").map(Number);
  const date = new Date(y, mo - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== mo - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

function validateBookingDateField(value: unknown): true | string {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return "Enter a booking date";
  if (!ISO_DATE_FORMAT.test(raw)) return "Use format YYYY-MM-DD";
  const parsed = parseLocalIsoDate(raw);
  if (!parsed) return "Invalid date";
  const min = new Date();
  min.setHours(0, 0, 0, 0);
  const day = new Date(parsed);
  day.setHours(0, 0, 0, 0);
  if (day < min) return "Date must be today or later";
  return true;
}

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
  onBookUnit: (b: BookingRequest) => void | Promise<void>;
}) {
  const ud = blocks[0]?.unit_data;
  const [timeRange, setTimeRange] = useState<[number, number]>([0, 0]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const bookingDateForm = useForm<{ bookingDate: string }>({
    defaultValues: {
      bookingDate: new Date().toISOString().slice(0, 10),
    },
    mode: "onChange",
  });
  const selectedDate = bookingDateForm.watch("bookingDate");
  const { errors: bookingDateErrors } = useFormState({
    control: bookingDateForm.control,
  });

  if (!ud || !availability) {
    return (
      <p className="text-sm text-muted-foreground">No unit data available.</p>
    );
  }

  const typeColors = unitTypeStyle(ud);
  const sc = STATUS_COLORS[availability.status];
  const price = availability.price_per_hour;
  const availableSlots = availability.available_slots.filter(
    (s) => s.available,
  );
  const availableMinutes = availableSlots
    .map((s) => toMinutes(s.time))
    .filter((m): m is number => m != null)
    .sort((a, b) => a - b);
  const availableSet = useMemo(
    () => new Set(availableSlots.map((s) => s.time)),
    [availableSlots],
  );
  const minDurationMinutes = 60 * (ud.minimum_reservation_time_hours ?? 1);
  const hasValidWindow = availableMinutes.length > 0;
  const availableFromMinutes = hasValidWindow ? availableMinutes[0]! : 9 * 60;
  const availableToMinutes = hasValidWindow
    ? availableMinutes[availableMinutes.length - 1]! + minDurationMinutes
    : 18 * 60;
  const selectedStartMinutes = timeRange[0];
  const selectedEndMinutes = timeRange[1];
  const selectedDurationMinutes =
    selectedEndMinutes > selectedStartMinutes
      ? selectedEndMinutes - selectedStartMinutes
      : 0;
  const selectedSlots = useMemo(() => {
    if (selectedDurationMinutes <= 0) return [];
    const out: string[] = [];
    for (
      let cursor = selectedStartMinutes;
      cursor < selectedEndMinutes;
      cursor += minDurationMinutes
    ) {
      out.push(toHm(cursor));
    }
    return out;
  }, [
    minDurationMinutes,
    selectedDurationMinutes,
    selectedEndMinutes,
    selectedStartMinutes,
  ]);
  const selectedHourCount = selectedSlots.length;
  const total = price * selectedHourCount;
  const needApproval = availability.need_approval ?? false;

  useEffect(() => {
    if (!hasValidWindow) {
      setTimeRange([availableFromMinutes, availableFromMinutes]);
      return;
    }
    setTimeRange([
      availableFromMinutes,
      Math.min(availableToMinutes, availableFromMinutes + minDurationMinutes),
    ]);
  }, [
    availableFromMinutes,
    availableToMinutes,
    hasValidWindow,
    minDurationMinutes,
  ]);

  const handleBook = async () => {
    const dateOk = await bookingDateForm.trigger("bookingDate");
    if (!dateOk) {
      setSubmitError(null);
      return;
    }
    if (!hasValidWindow || selectedHourCount <= 0) {
      setSubmitError("Please select a valid time range.");
      return;
    }
    if (
      selectedEndMinutes <= selectedStartMinutes ||
      selectedDurationMinutes % minDurationMinutes !== 0
    ) {
      setSubmitError("Please select a valid time range.");
      return;
    }
    if (!selectedSlots.every((slot) => availableSet.has(slot))) {
      setSubmitError(
        "Selected range includes unavailable times. Please adjust the range.",
      );
      return;
    }
    const booking: BookingRequest = {
      unit_id: availability.booking_unit_code ?? availability.unit_id,
      date: selectedDate || new Date().toISOString().slice(0, 10),
      slots: selectedSlots,
      total_price: total,
      need_approval: needApproval,
    };
    setSubmitError(null);
    setSubmitting(true);
    try {
      await onBookUnit(booking);
    } finally {
      setSubmitting(false);
    }
  };

  if (
    availability.status === "booked" ||
    availability.status === "maintenance"
  ) {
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
          This unit is{" "}
          {availability.status === "booked"
            ? "fully booked"
            : "under maintenance"}{" "}
          for the selected period.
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
          <img
            src={availability.images[0]}
            alt=""
            className="h-full w-full object-cover"
          />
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
            {unitTypeLabel(ud)}
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
            style={{ backgroundColor: sc.bg, color: sc.text }}
          >
            <span
              className="size-1.5 rounded-full"
              style={{ backgroundColor: sc.dot }}
            />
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
          <p className="text-sm font-medium">
            {Math.round(blocks.reduce((s, b) => s + b.width_m * b.length_m, 0))}
          </p>
          <p className="text-[10px] text-muted-foreground">sqm</p>
        </div>
        <div className="rounded-lg bg-muted/80 px-2 py-2 text-center">
          <p className="text-sm font-medium">{ud.code}</p>
          <p className="text-[10px] text-muted-foreground">Unit</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {availability.amenities.slice(0, 8).map((a) => (
          <span
            key={a}
            className="rounded-md bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground"
          >
            {a}
          </span>
        ))}
      </div>

      <div>
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Availability
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Pick booking date and time range within {toHm(availableFromMinutes)}-
          {toHm(availableToMinutes)}.
        </p>
        <Form {...bookingDateForm}>
          <div className="mt-3 grid gap-3">
            <FormDateInput
              form={bookingDateForm}
              name="bookingDate"
              label="Booking date"
              required
              placeholder="YYYY-MM-DD"
              wrapperClassName="space-y-1"
              labelClassName="text-xs font-medium text-muted-foreground"
              rules={{ validate: validateBookingDateField }}
              disabledDate={{
                before: new Date(new Date().setHours(0, 0, 0, 0)),
              }}
            />
            <div className="rounded-xl border border-border bg-card p-3">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs text-muted-foreground">
                  Time range
                </Label>
                <span className="text-xs font-medium">
                  {selectedDurationMinutes > 0
                    ? `${toAmPm(selectedStartMinutes)} – ${toAmPm(selectedEndMinutes)}`
                    : "No valid booking window"}
                </span>
              </div>
              <Slider
                className="mt-4"
                value={[selectedStartMinutes, selectedEndMinutes]}
                onValueChange={(next) => {
                  const [rawStart, rawEnd] = next;
                  if (rawStart == null || rawEnd == null) return;
                  const snappedStart =
                    availableFromMinutes +
                    Math.round(
                      (rawStart - availableFromMinutes) / minDurationMinutes,
                    ) *
                      minDurationMinutes;
                  const snappedEnd =
                    availableFromMinutes +
                    Math.round(
                      (rawEnd - availableFromMinutes) / minDurationMinutes,
                    ) *
                      minDurationMinutes;
                  const safeStart = Math.max(
                    availableFromMinutes,
                    Math.min(
                      snappedStart,
                      availableToMinutes - minDurationMinutes,
                    ),
                  );
                  const safeEnd = Math.max(
                    safeStart + minDurationMinutes,
                    Math.min(snappedEnd, availableToMinutes),
                  );
                  setTimeRange([safeStart, safeEnd]);
                }}
                min={availableFromMinutes}
                max={availableToMinutes}
                step={minDurationMinutes}
                minStepsBetweenThumbs={1}
                disabled={!hasValidWindow}
              />
            </div>
          </div>
        </Form>
        <p className="mt-2 text-xs text-muted-foreground">
          Rate: ฿ {price.toLocaleString()} / hr
        </p>
      </div>

      <div className="border-t border-border pt-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-lg font-semibold">฿ {total.toLocaleString()}</p>
            <p className="text-[11px] text-muted-foreground">
              ฿ {price.toLocaleString()} /{" "}
              {ud.minimum_reservation_time_hours ?? 1} hours
            </p>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {selectedHourCount * (ud.minimum_reservation_time_hours ?? 1)} hours
            selected
          </p>
        </div>
        {submitError ? (
          <p className="mt-3 text-sm text-destructive">{submitError}</p>
        ) : null}
        <Button
          className="mt-3 w-full font-medium"
          disabled={
            selectedHourCount === 0 ||
            submitting ||
            !!bookingDateErrors.bookingDate ||
            !hasValidWindow
          }
          type="button"
          onClick={() => void handleBook()}
        >
          {submitting
            ? "Submitting…"
            : selectedHourCount === 0
              ? "Select time to book"
              : `Book ${selectedHourCount * (ud.minimum_reservation_time_hours ?? 1)} hours — ฿ ${total.toLocaleString()}`}
        </Button>
      </div>
    </div>
  );
}
