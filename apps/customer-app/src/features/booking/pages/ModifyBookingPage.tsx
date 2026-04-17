import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm, useFormState } from "react-hook-form";
import {
  Button,
  Form,
  FormDateInput,
  Label,
  showToast,
  Skeleton,
  Slider,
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
  minSelectableModifyDate,
  slotsFromTimeRange,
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
import { useMyBookingInvoice } from "@customer-app/shared/queries/customer-invoice.query";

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

export function ModifyBookingPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const bookingQuery = useMyCustomerBooking(bookingId, {
    enabled: Boolean(bookingId?.trim()),
  });
  const updateMutation = useUpdateMyCustomerBooking();

  const b = bookingQuery.data ?? null;
  const bookingNumericId = b?.id ? Number(b.id) : undefined;
  const resolvedBookingId =
    typeof bookingNumericId === "number" && Number.isFinite(bookingNumericId)
      ? bookingNumericId
      : undefined;
  const invoiceQuery = useMyBookingInvoice(resolvedBookingId);
  const { key: exploreUnitKey, enabled: exploreEnabled } =
    exploreUnitRouteId(b);
  const spaceQuery = useExploreSpace(exploreUnitKey, {
    enabled: exploreEnabled && Boolean(b),
  });
  const unit = spaceQuery.data ?? null;

  const [timeRange, setTimeRange] = useState<[number, number]>([0, 0]);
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
  const availableFromMinutes = toMinutes(unit?.availableFromTime) ?? 9 * 60;
  const availableToMinutes = toMinutes(unit?.availableToTime) ?? 18 * 60;
  const minDurationMinutes = Math.max(
    60,
    Math.round(((unit?.minimumReservationTimeHours ?? 1) || 1) * 60),
  );
  const hasValidWindow =
    availableToMinutes - availableFromMinutes >= minDurationMinutes;

  const selectedStartMinutes = timeRange[0];
  const selectedEndMinutes = timeRange[1];
  const selectedDurationMinutes =
    selectedEndMinutes > selectedStartMinutes
      ? selectedEndMinutes - selectedStartMinutes
      : 0;
  const startTime = selectedDurationMinutes > 0 ? toHm(selectedStartMinutes) : "";
  const endTime = selectedDurationMinutes > 0 ? toHm(selectedEndMinutes) : "";

  const loading = bookingQuery.isPending;
  const fetchError = bookingQuery.isError
    ? extractApiErrorMessage(bookingQuery.error)
    : null;

  const invoice = invoiceQuery.data;
  const invoicePendingForGate =
    b != null && b.status === "CONFIRMED" && invoiceQuery.isPending;
  const invoiceErrorForGate =
    b != null && b.status === "CONFIRMED" && invoiceQuery.isError;
  const canModify =
    b != null &&
    canCustomerModifyOrCancelBooking({
      status: b.status,
      bookingDate: b.booking_date,
      invoice,
      invoicePending: invoicePendingForGate,
      invoiceError: invoiceErrorForGate,
    });
  const modifyBlockedReason =
    b != null &&
    (b.status === "PENDING_APPROVAL" || b.status === "CONFIRMED")
      ? customerModifyCancelBlockedReason({
          status: b.status,
          bookingDate: b.booking_date,
          invoice,
          invoicePending: invoicePendingForGate,
          invoiceError: invoiceErrorForGate,
        })
      : null;

  useEffect(() => {
    if (!b) return;
    reset({ bookingDate: b.booking_date });
  }, [b?.booking_date, b?.id, reset]);

  useEffect(() => {
    if (!b || !hasValidWindow) {
      if (b && !hasValidWindow) {
        setTimeRange([availableFromMinutes, availableFromMinutes]);
      }
      return;
    }
    const slotMins = b.slots
      .map((s) => toMinutes(s))
      .filter((m): m is number => m != null)
      .sort((a, c) => a - c);
    if (slotMins.length === 0) {
      setTimeRange([
        availableFromMinutes,
        Math.min(availableToMinutes, availableFromMinutes + minDurationMinutes),
      ]);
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
    setTimeRange([safeStart, safeEnd]);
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

    if (!hasValidWindow || !startTime || !endTime || selectedDurationMinutes <= 0) {
      setLocalError("Please select a valid time range.");
      return;
    }
    const start = selectedStartMinutes;
    const end = selectedEndMinutes;
    if (end <= start || selectedDurationMinutes % minDurationMinutes !== 0) {
      setLocalError("Please select a valid time range.");
      return;
    }
    const slots = slotsFromTimeRange(start, end, minDurationMinutes);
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
        navigate(`/bookings/${updated.id}`);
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
      <div className="space-y-4">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }

  const disabledControls = !canModify || updateMutation.isPending;

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-8">
      <p className="text-sm text-muted-foreground">
        Adjust date or time for{" "}
        <span className="font-medium text-foreground">Unit {b.unit_id}</span>.
      </p>
      <p className="text-xs text-muted-foreground">
        Current: {formatBookingDateLabel(b.booking_date)} ·{" "}
        {formatSlotsRange(b.slots)}
      </p>
      {!canModify ? (
        <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          {modifyBlockedReason ??
            "This booking cannot be edited in its current status. Open the booking for details."}
        </p>
      ) : null}

      <section>
        <h2 className="mb-2 text-sm font-semibold">Availability</h2>
        <p className="text-xs text-muted-foreground">
          Pick booking date and time range within {toHm(availableFromMinutes)}–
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
              rules={{ validate: validateModifyBookingDateField(b.booking_date) }}
              disabledDate={{
                before: minSelectableModifyDate(b.booking_date),
              }}
              disabled={disabledControls}
            />
            <div className="rounded-xl border border-border bg-card p-3">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs text-muted-foreground">Time range</Label>
                <span className="text-sm font-medium">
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
                disabled={
                  disabledControls || !slotSelectable || !hasValidWindow
                }
              />
            </div>
          </div>
        </Form>
        {unit ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Min duration: {unit.minimumReservationTimeHours} hour(s)
          </p>
        ) : null}
      </section>

      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Summary</h2>
        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Date</dt>
            <dd>{selectedDate || b.booking_date}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Time</dt>
            <dd>
              {selectedDurationMinutes > 0
                ? `${toAmPm(selectedStartMinutes)} – ${toAmPm(selectedEndMinutes)}`
                : "Select time range"}
            </dd>
          </div>
        </dl>
        {localError ? (
          <p className="mt-3 text-sm text-destructive">{localError}</p>
        ) : null}
        <Button
          className="mt-4 w-full"
          type="button"
          onClick={() => void handleSave()}
          disabled={
            disabledControls ||
            !!bookingDateErrors.bookingDate ||
            !hasValidWindow ||
            !slotSelectable ||
            selectedDurationMinutes <= 0
          }
        >
          {updateMutation.isPending ? "Saving…" : "Save changes"}
        </Button>
        <Button asChild variant="outline" className="mt-2 w-full">
          <Link to={`/bookings/${b.id}`}>Back to booking</Link>
        </Button>
      </div>
    </div>
  );
}
