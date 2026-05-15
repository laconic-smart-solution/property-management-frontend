import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button, Input, Label, showToast } from "@repo/ui";
import { BookingTimeRangeFields } from "../components/BookingTimeRangeFields";
import { LilyUserCombobox } from "../components/LilyUserCombobox";
import { PrtyUnitCombobox } from "../components/PrtyUnitCombobox";
import { extractApiErrorMessage } from "../shared/api/extract-api-error-message";
import { bookingService } from "../shared/services/booking.service";
import type { CustomerBooking } from "../shared/types/booking.types";
import { canAdminEditCustomerBookingStatus } from "../shared/lib/admin-customer-booking-edit";
import {
  buildSlotsFromRange,
  slotToMinutes,
  slotsToRangeFields,
} from "../shared/lib/customer-booking-slot-range";
import {
  computeTimesAfterEndChange,
  computeTimesAfterStartChange,
  ensureMinDurationEnd,
} from "../shared/lib/booking-time-range-adjust";
import type { LilyUserDto } from "../shared/types/lily-user.types";

function customerDtoFromBooking(b: CustomerBooking): LilyUserDto | null {
  const rawId = b.customer_id;
  if (!rawId) return null;
  const id = Number(rawId);
  if (!Number.isFinite(id)) return null;
  const full = b.customer_name?.trim() ?? "";
  const parts = full.split(/\s+/).filter(Boolean);
  return {
    id,
    email: b.customer_email,
    firstName: parts[0],
    lastName: parts.length > 1 ? parts.slice(1).join(" ") : undefined,
  };
}

export function CustomerBookingEditPage() {
  const { bookingId = "" } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState<CustomerBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [stepMinutes, setStepMinutes] = useState(60);
  const [slotsEvenlySpaced, setSlotsEvenlySpaced] = useState(true);
  const [totalPrice, setTotalPrice] = useState("0");
  const [currencyCode, setCurrencyCode] = useState("THB");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!bookingId) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void bookingService
      .getCustomerBookingByIdAdmin(bookingId)
      .then((row) => {
        if (cancelled) return;
        setBooking(row ?? null);
        if (row) {
          setDate(row.booking_date?.slice(0, 10) ?? "");
          const { start, end, step, evenlySpaced } = slotsToRangeFields(row.slots ?? []);
          setStartTime(start);
          setEndTime(end);
          setStepMinutes(step);
          setSlotsEvenlySpaced(evenlySpaced);
          setTotalPrice(String(row.total_price ?? 0));
          setCurrencyCode(row.currency_code?.trim() || "THB");
        }
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setLoadError(extractApiErrorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  const customerSnapshot = useMemo(
    () => (booking ? customerDtoFromBooking(booking) : null),
    [booking],
  );

  const canEdit = booking != null && canAdminEditCustomerBookingStatus(booking.status);

  useEffect(() => {
    if (!canEdit) return;
    const nextEnd = ensureMinDurationEnd({
      startHm: startTime,
      endHm: endTime,
      stepMinutes,
      unit: null,
      whenNoUnitMinFallback: { useHourDefault: false },
    });
    if (nextEnd != null && nextEnd !== endTime) setEndTime(nextEnd);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when slot grid / editability changes
  }, [stepMinutes, canEdit]);

  const generatedSlots = useMemo(() => {
    const start = slotToMinutes(startTime);
    const end = slotToMinutes(endTime);
    if (start == null || end == null) return [];
    return buildSlotsFromRange(start, end, stepMinutes);
  }, [startTime, endTime, stepMinutes]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking || !canEdit) return;
    const start = slotToMinutes(startTime);
    const end = slotToMinutes(endTime);
    if (start == null || end == null) {
      showToast.error({ title: "Invalid times", description: "Use HH:mm for start and end." });
      return;
    }
    const slots = buildSlotsFromRange(start, end, stepMinutes);
    if (!date) {
      showToast.error({ title: "Date required" });
      return;
    }
    if (slots.length === 0) {
      showToast.error({
        title: "No time range",
        description: "End time must be after start time with at least one slot.",
      });
      return;
    }
    const priceNum = Number(totalPrice);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      showToast.error({ title: "Invalid price", description: "Enter a valid total price." });
      return;
    }
    setSaving(true);
    try {
      const updated = await bookingService.updateCustomerBookingAdmin(booking.id, {
        date,
        slots,
        totalPrice: priceNum,
        currencyCode: currencyCode.trim() || "THB",
      });
      if (!updated) throw new Error("No response");
      showToast.success({ title: "Booking updated" });
      navigate(`/bookings/customer-bookings/${booking.id}`);
    } catch (err: unknown) {
      showToast.error({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Could not update booking.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <p className="text-sm text-stone-500">Loading…</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-4 rounded-xl border border-red-200 bg-red-50 p-6">
        <p className="text-sm text-red-800">{loadError}</p>
        <Button variant="outline" size="sm" asChild>
          <Link to="/bookings/customer-bookings">Back</Link>
        </Button>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-6">
        <p className="text-sm text-stone-500">Booking not found.</p>
        <Button variant="outline" size="sm" asChild>
          <Link to="/bookings/customer-bookings">Back</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm text-stone-500">Customer bookings</p>
          <h2 className="text-xl font-semibold text-stone-900">Edit booking</h2>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link to={`/bookings/customer-bookings/${booking.id}`}>Cancel</Link>
        </Button>
      </div>

      {!canEdit ? (
        <p className="text-sm text-amber-800">
          This booking cannot be edited in its current status ({booking.status}). Staff can change status from the
          detail page.
        </p>
      ) : null}

      <form className="space-y-4 rounded-xl border border-stone-200 bg-white p-6" onSubmit={onSubmit} noValidate>
        <div className="space-y-2">
          <Label>Customer</Label>
          {customerSnapshot ? (
            <LilyUserCombobox value={customerSnapshot} onChange={() => {}} disabled />
          ) : (
            <p className="text-sm text-stone-600">{booking.customer_email || "—"}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label>Unit</Label>
          <PrtyUnitCombobox
            valueRef={booking.unit_id}
            selectedUnit={null}
            fallbackLabel={
              [booking.unit_name, booking.unit_id].filter(Boolean).join(" · ") || booking.unit_id || undefined
            }
            onChange={() => {}}
            disabled
          />
          <p className="text-xs text-stone-500">Unit and customer are fixed for an existing booking.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ed-date">Booking date</Label>
          <Input
            id="ed-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={!canEdit}
            required
          />
        </div>
        <BookingTimeRangeFields
          startTime={startTime}
          endTime={endTime}
          onStartChange={(nextStart) => {
            if (!canEdit) return;
            const out = computeTimesAfterStartChange({
              newStartHm: nextStart,
              prevEndHm: endTime,
              stepMinutes,
              unit: null,
              whenNoUnitMinFallback: { useHourDefault: false },
            });
            if (out) {
              setStartTime(out.start);
              setEndTime(out.end);
            } else {
              setStartTime(nextStart);
            }
          }}
          onEndChange={(nextEnd) => {
            if (!canEdit) return;
            const out = computeTimesAfterEndChange({
              prevStartHm: startTime,
              newEndHm: nextEnd,
              stepMinutes,
              unit: null,
            });
            if (out) setEndTime(out.end);
            else setEndTime(nextEnd);
          }}
          stepMinutes={stepMinutes}
          disabled={!canEdit}
          startId="ed-start"
          endId="ed-end"
        />
        <div className="space-y-2">
          <Label htmlFor="ed-step">Slot step (minutes)</Label>
          <Input
            id="ed-step"
            type="number"
            min={15}
            step={15}
            value={stepMinutes}
            onChange={(e) => setStepMinutes(Number(e.target.value) || 60)}
            disabled={!canEdit}
          />
        </div>
        {!canEdit ? null : !slotsEvenlySpaced ? (
          <p className="rounded-md border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900">
            Original slots used mixed intervals. Values below are a best guess — check the preview matches what you
            want before saving.
          </p>
        ) : null}
        {!canEdit ? null : (
          <div className="rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-700">
            <span className="font-medium text-stone-800">Preview: </span>
            {generatedSlots.length > 0 ? generatedSlots.join(", ") : "—"}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ed-price">Total price</Label>
            <Input
              id="ed-price"
              type="number"
              min={0}
              step="0.01"
              value={totalPrice}
              onChange={(e) => setTotalPrice(e.target.value)}
              disabled={!canEdit}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ed-ccy">Currency</Label>
            <Input
              id="ed-ccy"
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())}
              disabled={!canEdit}
              placeholder="THB"
            />
          </div>
        </div>
        <Button type="submit" className="w-full" disabled={saving || !canEdit}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </form>
    </div>
  );
}
