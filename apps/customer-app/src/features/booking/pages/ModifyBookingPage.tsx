import { useEffect, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm, useFormState } from "react-hook-form";
import { ArrowLeft, Calendar, Clock, MapPin } from "lucide-react";
import {
  Button,
  cn,
  Form,
  FormDateInput,
  Label,
  showToast,
  Skeleton,
} from "@repo/ui";
import type { CustomerBooking } from "@repo/booking-reservation";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import {
  formatBookingDateLabel,
  formatSlotsRange,
} from "@customer-app/features/booking/lib/customer-booking-display";
import {
  canCustomerModifyOrCancelBooking,
  customerModifyCancelBlockedReason,
} from "@customer-app/features/booking/lib/booking-detail-actions";
import {
  formatDuration,
  minSelectableModifyDate,
  parseTimeInput,
  slotsFromTimeRange,
  snapEndToGrid,
  snapStartToGrid,
  toAmPm,
  toHm,
  toMinutes,
  validateModifyBookingDateField,
} from "@customer-app/features/booking/lib/modify-booking-time";
import {
  useMyCustomerBooking,
  useUpdateMyCustomerBooking,
} from "@customer-app/shared/queries/customer-booking.query";
import { useExploreSpace } from "@customer-app/shared/queries/customer-explore.query";


/** Property unit id for explore APIs: prefer API `prtyUnitId`, else numeric `unitId` string. */
function exploreUnitRouteId(booking: CustomerBooking | null): {
  key: string;
  enabled: boolean;
} {
  if (!booking) return { key: "", enabled: false };
  if (booking.prty_unit_id != null) {
    return { key: String(booking.prty_unit_id), enabled: true };
  }
  const u = booking.unit_id?.trim() ?? "";
  if (!u) return { key: "", enabled: false };
  const numericUnitOnly = /^\d+$/.test(u);
  return { key: u, enabled: numericUnitOnly };
}

function formatMinBookingLabel(hours: number | undefined): string {
  const normalized = hours != null && Number.isFinite(hours) && hours > 0 ? hours : 1;
  if (normalized < 1) {
    return `${Math.round(normalized * 60)} min`;
  }
  if (Number.isInteger(normalized)) {
    return `${normalized}h`;
  }
  return `${normalized.toFixed(2).replace(/\.?0+$/, "")}h`;
}

export function ModifyBookingPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const bookingQuery = useMyCustomerBooking(bookingId, {
    enabled: Boolean(bookingId?.trim()),
  });
  const updateMutation = useUpdateMyCustomerBooking();

  const b = bookingQuery.data ?? null;
  const { key: exploreUnitKey, enabled: exploreEnabled } =
    exploreUnitRouteId(b);
  const spaceQuery = useExploreSpace(exploreUnitKey, {
    enabled: exploreEnabled && Boolean(b),
  });
  const unit = spaceQuery.data ?? null;

  const [startMinutes, setStartMinutes] = useState(0);
  const [endMinutes, setEndMinutes] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);

  const bookingDateForm = useForm<{ bookingDate: string }>({
    defaultValues: { bookingDate: "" },
    mode: "onChange",
  });
  const { reset } = bookingDateForm;
  const selectedDate = bookingDateForm.watch("bookingDate");
  const { errors: bookingDateErrors } = useFormState({
    control: bookingDateForm.control,
  });

  const slotSelectable = unit?.availability !== "unavailable";
  const availableFromMinutes = toMinutes(unit?.availableFromTime) ?? 8 * 60;
  const availableToMinutes = toMinutes(unit?.availableToTime) ?? 22 * 60;
  const minDurationMinutes = Math.max(
    1,
    Math.round(((unit?.minimumReservationTimeHours ?? 1) || 1) * 60),
  );
  const hasValidWindow =
    availableToMinutes - availableFromMinutes >= minDurationMinutes;
  const timeStepSeconds = minDurationMinutes * 60;

  const selectedDuration =
    endMinutes > startMinutes ? endMinutes - startMinutes : 0;
  const startTime = selectedDuration > 0 ? toHm(startMinutes) : "";
  const endTime = selectedDuration > 0 ? toHm(endMinutes) : "";
  const durationTooShort =
    selectedDuration > 0 && selectedDuration < minDurationMinutes;

  const loading = bookingQuery.isPending;
  const fetchError = bookingQuery.isError
    ? extractApiErrorMessage(bookingQuery.error)
    : null;

  const canModify =
    b != null &&
    canCustomerModifyOrCancelBooking({
      status: b.status,
      bookingDate: b.booking_date,
    });
  const modifyBlockedReason =
    b != null
      ? customerModifyCancelBlockedReason({
          status: b.status,
          bookingDate: b.booking_date,
        })
      : null;

  const spaceTitle =
    unit?.name?.trim() || (b ? `Unit ${b.unit_id}` : "Booking");

  useEffect(() => {
    if (!b) return;
    reset({ bookingDate: b.booking_date });
  }, [b?.booking_date, b?.id, reset]);

  useEffect(() => {
    if (!b || !hasValidWindow) {
      if (b && !hasValidWindow) {
        setStartMinutes(availableFromMinutes);
        setEndMinutes(availableFromMinutes);
      }
      return;
    }
    const slotMins = b.slots
      .map((s) => toMinutes(s))
      .filter((m): m is number => m != null)
      .sort((a, c) => a - c);
    if (slotMins.length === 0) {
      setStartMinutes(availableFromMinutes);
      setEndMinutes(
        Math.min(availableToMinutes, availableFromMinutes + minDurationMinutes),
      );
      return;
    }
    const rawStart = slotMins[0]!;
    const rawEnd = slotMins[slotMins.length - 1]! + minDurationMinutes;
    const snappedStart =
      availableFromMinutes +
      Math.round((rawStart - availableFromMinutes) / minDurationMinutes) *
        minDurationMinutes;
    const snappedEnd =
      availableFromMinutes +
      Math.round((rawEnd - availableFromMinutes) / minDurationMinutes) *
        minDurationMinutes;
    const safeStart = Math.max(
      availableFromMinutes,
      Math.min(snappedStart, availableToMinutes - minDurationMinutes),
    );
    const safeEnd = Math.max(
      safeStart + minDurationMinutes,
      Math.min(snappedEnd, availableToMinutes),
    );
    setStartMinutes(safeStart);
    setEndMinutes(safeEnd);
  }, [
    b?.id,
    b?.slots?.join("|"),
    availableFromMinutes,
    availableToMinutes,
    minDurationMinutes,
    hasValidWindow,
  ]);

  async function handleSave() {
    setLocalError(null);
    if (!b) return;

    const dateOk = await bookingDateForm.trigger("bookingDate");
    if (!dateOk) return;

    if (
      !hasValidWindow ||
      !startTime ||
      !endTime ||
      selectedDuration <= 0 ||
      durationTooShort
    ) {
      setLocalError("Please select a valid time range.");
      return;
    }
    if (
      endMinutes <= startMinutes ||
      selectedDuration % minDurationMinutes !== 0
    ) {
      setLocalError("Please select a valid time range.");
      return;
    }
    const slots = slotsFromTimeRange(
      startMinutes,
      endMinutes,
      minDurationMinutes,
    );
    if (slots.length === 0) {
      setLocalError("Please select a valid time range.");
      return;
    }

    try {
      const updated = await updateMutation.mutateAsync({
        bookingId: b.id,
        date: selectedDate || b.booking_date,
        slots,
      });
      if (updated) {
        showToast.success({ title: "Booking updated" });
        navigate(appHref(`bookings/${updated.id}`));
      }
    } catch (err: unknown) {
      showToast.error({
        title: "Could not update booking",
        description: extractApiErrorMessage(err),
      });
    }
  }

  if (!bookingId?.trim()) {
    return (
      <p className="text-sm text-destructive">Missing booking id in URL.</p>
    );
  }

  if (fetchError) {
    return <p className="text-sm text-destructive">{fetchError}</p>;
  }

  if (loading || !b) {
    return (
      <div className="space-y-4 pb-8">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-96 w-full max-w-5xl rounded-2xl" />
      </div>
    );
  }

  const disabledControls = !canModify || updateMutation.isPending;

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-8">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 w-fit gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <Link to={appHref(`bookings/${b.id}`)}>
          <ArrowLeft className="size-4" />
          Back to booking
        </Link>
      </Button>

      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Adjust date &amp; time
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{spaceTitle}</span>
          <span className="mx-1.5 text-border">·</span>
          Current: {formatBookingDateLabel(b.booking_date)} ·{" "}
          {formatSlotsRange(b.slots)}
        </p>
        {unit ? (
          <p className="mt-1.5 flex items-start gap-1.5 text-xs text-muted-foreground">
            <MapPin className="mt-0.5 size-3.5 shrink-0" />
            <span>
              {[unit.projectName, unit.buildingName, unit.floorLabel]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </p>
        ) : null}
      </div>

      {!canModify ? (
        <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          {modifyBlockedReason ??
            (b.status === "PENDING_APPROVAL"
              ? "This booking cannot be edited in its current status. Open the booking for details."
              : "This booking is approved. Date, time, and cancellation are no longer available here. Contact us if you need help.")}
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="h-1 w-full bg-primary" />

        <div className="px-5 pt-4 pb-2">
          <h2 className="text-base font-semibold text-foreground">
            Availability
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Choose date and time within {toAmPm(availableFromMinutes)} –{" "}
            {toAmPm(availableToMinutes)} · Min{" "}
            {formatMinBookingLabel(unit?.minimumReservationTimeHours)}
          </p>
        </div>

        <div className="space-y-4 px-5 py-4">
          <Form {...bookingDateForm}>
            <FormDateInput
              form={bookingDateForm}
              name="bookingDate"
              label="Date"
              required
              placeholder="YYYY-MM-DD"
              wrapperClassName="space-y-1.5"
              labelClassName="text-xs font-medium text-muted-foreground"
              rules={{ validate: validateModifyBookingDateField(b.booking_date) }}
              disabledDate={{
                before: minSelectableModifyDate(b.booking_date),
              }}
              disabled={disabledControls}
            />
          </Form>

          <div>
            <Label className="text-xs font-medium text-muted-foreground">
              Time range
            </Label>
            <div className="mt-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div className="relative min-w-0">
                <Clock className="pointer-events-none absolute left-3 top-1/2 z-10 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="time"
                  step={timeStepSeconds}
                  min={toHm(availableFromMinutes)}
                  max={toHm(availableToMinutes - minDurationMinutes)}
                  value={hasValidWindow ? toHm(startMinutes) : ""}
                  disabled={
                    disabledControls || !slotSelectable || !hasValidWindow
                  }
                  onChange={(e) => {
                    const parsed = parseTimeInput(e.target.value);
                    if (parsed == null) return;
                    const next = snapStartToGrid(
                      parsed,
                      availableFromMinutes,
                      availableToMinutes,
                      minDurationMinutes,
                    );
                    setStartMinutes(next);
                    if (endMinutes < next + minDurationMinutes) {
                      setEndMinutes(
                        Math.min(
                          next + minDurationMinutes,
                          availableToMinutes,
                        ),
                      );
                    } else {
                      setEndMinutes(
                        snapEndToGrid(
                          endMinutes,
                          next,
                          availableToMinutes,
                          minDurationMinutes,
                        ),
                      );
                    }
                  }}
                  className={cn(
                    "h-11 w-full min-w-0 rounded-lg border border-border bg-background py-2 pl-9 pr-2 text-sm font-medium tabular-nums text-foreground shadow-sm outline-none transition-[border-color,box-shadow]",
                    "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                  )}
                  aria-label="Start time"
                />
              </div>

              <span
                className="shrink-0 text-sm text-muted-foreground"
                aria-hidden
              >
                →
              </span>

              <div className="relative min-w-0">
                <Clock className="pointer-events-none absolute left-3 top-1/2 z-10 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="time"
                  step={timeStepSeconds}
                  min={toHm(
                    Math.min(
                      startMinutes + minDurationMinutes,
                      availableToMinutes,
                    ),
                  )}
                  max={toHm(availableToMinutes)}
                  value={hasValidWindow ? toHm(endMinutes) : ""}
                  disabled={
                    disabledControls || !slotSelectable || !hasValidWindow
                  }
                  onChange={(e) => {
                    const parsed = parseTimeInput(e.target.value);
                    if (parsed == null) return;
                    setEndMinutes(
                      snapEndToGrid(
                        parsed,
                        startMinutes,
                        availableToMinutes,
                        minDurationMinutes,
                      ),
                    );
                  }}
                  className={cn(
                    "h-11 w-full min-w-0 rounded-lg border border-border bg-background py-2 pl-9 pr-2 text-sm font-medium tabular-nums text-foreground shadow-sm outline-none transition-[border-color,box-shadow]",
                    "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                  )}
                  aria-label="End time"
                />
              </div>
            </div>

            {selectedDuration > 0 ? (
              <p
                className={cn(
                  "mt-2 flex items-center gap-1.5 text-xs",
                  durationTooShort
                    ? "text-destructive"
                    : "text-muted-foreground",
                )}
              >
                <Clock className="size-3" />
                Duration: {formatDuration(selectedDuration)}
                {durationTooShort &&
                  ` (minimum ${formatDuration(minDurationMinutes)})`}
              </p>
            ) : !hasValidWindow ? (
              <p className="mt-2 text-xs text-destructive">
                No available booking window for this unit.
              </p>
            ) : null}
          </div>
        </div>

      </section>

      <aside className="overflow-hidden rounded-2xl border border-brass/35 bg-card shadow-md lg:sticky lg:top-24">
        <div className="h-1 w-full bg-linear-to-r from-brass/70 via-brass to-brass/70" />
        <div className="space-y-4 px-5 py-4">
          <h2 className="text-base font-semibold text-foreground">Your change</h2>

          <div className="space-y-3 text-sm">
            <div className="rounded-xl bg-muted/50 px-3 py-2.5">
              <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Current
              </p>
              <p className="mt-1 font-medium text-muted-foreground">
                {formatBookingDateLabel(b.booking_date)}
              </p>
              <p className="text-muted-foreground">{formatSlotsRange(b.slots)}</p>
            </div>

            <div className="rounded-xl border border-primary/25 bg-primary/5 px-3 py-2.5">
              <p className="text-[11px] font-semibold tracking-wider text-primary uppercase">
                New
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-semibold text-foreground">
                <Calendar className="size-3.5 shrink-0 text-muted-foreground" />
                {selectedDate
                  ? new Date(selectedDate + "T12:00:00").toLocaleDateString("en-GB", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "—"}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-foreground">
                <Clock className="size-3.5 shrink-0 text-muted-foreground" />
                {selectedDuration > 0
                  ? `${toAmPm(startMinutes)} – ${toAmPm(endMinutes)} (${formatDuration(selectedDuration)})`
                  : "Select time"}
              </p>
            </div>
          </div>

          {localError ? (
            <p className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              {localError}
            </p>
          ) : null}

          <div className="space-y-2">
            <Button
              className="h-11 w-full text-base font-semibold"
              type="button"
              onClick={() => void handleSave()}
              disabled={
                disabledControls ||
                !!bookingDateErrors.bookingDate ||
                !hasValidWindow ||
                !slotSelectable ||
                selectedDuration <= 0 ||
                durationTooShort
              }
            >
              {updateMutation.isPending ? "Saving…" : "Save changes"}
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link to={appHref(`bookings/${b.id}`)}>Cancel</Link>
            </Button>
          </div>
        </div>
      </aside>
      </div>
    </div>
  );
}
