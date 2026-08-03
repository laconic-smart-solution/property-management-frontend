import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  showToast,
} from "@repo/ui";
import type { PrtyUnitDto } from "@repo/property-management/src/shared/types/prty-api.types";
import { BookingTimeRangeFields } from "./BookingTimeRangeFields";
import { LilyUserCombobox } from "./LilyUserCombobox";
import { PrtyUnitCombobox } from "./PrtyUnitCombobox";
import { bookingService } from "../shared/services/booking.service";
import type { LilyUserDto } from "../shared/types/lily-user.types";
import {
  buildBookedSlotsByPrtyUnitId,
  isPrtyUnitFreeForAdminSlotSelection,
} from "../shared/lib/admin-booking-unit-availability";
import { buildSlotsFromRange, slotToMinutes } from "../shared/lib/customer-booking-slot-range";
import {
  computeTimesAfterEndChange,
  computeTimesAfterStartChange,
  ensureMinDurationEnd,
  formatAdminMinBookingLabel,
} from "../shared/lib/booking-time-range-adjust";

interface CustomerBookingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function CustomerBookingFormDialog({ open, onOpenChange, onSuccess }: CustomerBookingFormDialogProps) {
  const [selectedUser, setSelectedUser] = useState<LilyUserDto | null>(null);

  const [unitRef, setUnitRef] = useState("");
  const [unitDetail, setUnitDetail] = useState<PrtyUnitDto | null>(null);

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [stepMinutes, setStepMinutes] = useState(60);
  const [totalPrice, setTotalPrice] = useState("0");
  const [currencyCode, setCurrencyCode] = useState("THB");
  const [saving, setSaving] = useState(false);
  const [bookedSlotsByUnitId, setBookedSlotsByUnitId] = useState<Map<number, Set<string>> | null>(null);
  const [occupancyLoading, setOccupancyLoading] = useState(false);

  const requestedSlots = useMemo(() => {
    const start = slotToMinutes(startTime);
    const end = slotToMinutes(endTime);
    if (start == null || end == null) return [];
    return buildSlotsFromRange(start, end, stepMinutes);
  }, [startTime, endTime, stepMinutes]);

  useEffect(() => {
    if (!date?.trim() || requestedSlots.length === 0) {
      setBookedSlotsByUnitId(null);
      setOccupancyLoading(false);
      return;
    }
    let cancelled = false;
    setOccupancyLoading(true);
    setBookedSlotsByUnitId(null);
    const t = window.setTimeout(() => {
      void bookingService
        .listCustomerBookingsForDate(date)
        .then((rows) => {
          if (cancelled) return;
          setBookedSlotsByUnitId(buildBookedSlotsByPrtyUnitId(rows));
        })
        .catch(() => {
          if (!cancelled) setBookedSlotsByUnitId(new Map());
        })
        .finally(() => {
          if (!cancelled) setOccupancyLoading(false);
        });
    }, 320);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [date, requestedSlots.join("|")]);

  useEffect(() => {
    if (!unitDetail || requestedSlots.length === 0 || bookedSlotsByUnitId === null) return;
    if (
      !isPrtyUnitFreeForAdminSlotSelection(
        unitDetail,
        requestedSlots,
        stepMinutes,
        bookedSlotsByUnitId,
      )
    ) {
      setUnitRef("");
      setUnitDetail(null);
    }
  }, [unitDetail?.id, requestedSlots.join("|"), stepMinutes, bookedSlotsByUnitId]);

  useEffect(() => {
    const nextEnd = ensureMinDurationEnd({
      startHm: startTime,
      endHm: endTime,
      stepMinutes,
      unit: unitDetail,
    });
    if (nextEnd != null && nextEnd !== endTime) setEndTime(nextEnd);
  }, [unitDetail?.id, unitDetail?.minimumReservationTimeHours, stepMinutes]);

  const slotAvailabilityPayload = useMemo(
    () =>
      requestedSlots.length > 0
        ? { requestedSlots, stepMinutes, bookedSlotsByUnitId }
        : null,
    [requestedSlots, stepMinutes, bookedSlotsByUnitId],
  );

  function resetForm() {
    setSelectedUser(null);
    setUnitRef("");
    setUnitDetail(null);
    setDate(new Date().toISOString().slice(0, 10));
    setStartTime("09:00");
    setEndTime("10:00");
    setStepMinutes(60);
    setTotalPrice("0");
    setCurrencyCode("THB");
    setSaving(false);
    setBookedSlotsByUnitId(null);
    setOccupancyLoading(false);
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) {
      showToast.error({ title: "Customer required", description: "Select a customer for this booking." });
      return;
    }
    if (!selectedUser.authServerUserId?.trim()) {
      showToast.error({
        title: "Invalid customer",
        description: "This user has no SSO id and cannot receive floor-plan bookings.",
      });
      return;
    }
    const uid = unitRef.trim();
    if (!uid) {
      showToast.error({ title: "Unit required", description: "Select a unit from the list." });
      return;
    }
    const start = slotToMinutes(startTime);
    const end = slotToMinutes(endTime);
    if (start == null || end == null) {
      showToast.error({ title: "Invalid times", description: "Use HH:mm for start and end." });
      return;
    }
    const slots = buildSlotsFromRange(start, end, stepMinutes);
    if (slots.length === 0) {
      showToast.error({
        title: "No slots",
        description: "End time must be after start time with at least one step interval.",
      });
      return;
    }
    const price = Number(totalPrice);
    if (!Number.isFinite(price) || price < 0) {
      showToast.error({ title: "Invalid price", description: "Enter a valid total price." });
      return;
    }
    setSaving(true);
    try {
      await bookingService.createCustomerBookingAdmin({
        customerUserId: selectedUser.id,
        unitId: uid,
        date,
        slots,
        totalPrice: price,
        currencyCode: currencyCode.trim() || "THB",
      });
      showToast.success({ title: "Booking created" });
      resetForm();
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      showToast.error({
        title: "Create failed",
        description: err instanceof Error ? err.message : "Could not create booking.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New booking</DialogTitle>
          <DialogDescription>Create a new customer booking.</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label>Customer (required)</Label>
            <LilyUserCombobox value={selectedUser} onChange={setSelectedUser} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="book-date">Date</Label>
              <Input id="book-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="step">Slot step (minutes)</Label>
              <Input
                id="step"
                type="number"
                min={15}
                step={15}
                value={stepMinutes}
                onChange={(e) => setStepMinutes(Number(e.target.value) || 60)}
              />
            </div>
          </div>

          <BookingTimeRangeFields
            startTime={startTime}
            endTime={endTime}
            onStartChange={(nextStart) => {
              const out = computeTimesAfterStartChange({
                newStartHm: nextStart,
                prevEndHm: endTime,
                stepMinutes,
                unit: unitDetail,
              });
              if (out) {
                setStartTime(out.start);
                setEndTime(out.end);
              } else {
                setStartTime(nextStart);
              }
            }}
            onEndChange={(nextEnd) => {
              const out = computeTimesAfterEndChange({
                prevStartHm: startTime,
                newEndHm: nextEnd,
                stepMinutes,
                unit: unitDetail,
              });
              if (out) setEndTime(out.end);
              else setEndTime(nextEnd);
            }}
            stepMinutes={stepMinutes}
            startId="book-start"
            endId="book-end"
          />
          {unitDetail ? (
            <p className="text-xs text-stone-500">
              Available {unitDetail.availableFromTime ?? "09:00"} – {unitDetail.availableToTime ?? "18:00"} · Min{" "}
              {formatAdminMinBookingLabel(unitDetail.minimumReservationTimeHours)}
            </p>
          ) : (
            <p className="text-xs text-stone-500">
              Select a unit to enforce venue minimum duration; until then end time extends by at least 1 hour when you
              change start.
            </p>
          )}

          <div className="space-y-2">
            <Label>Unit (required)</Label>
            <PrtyUnitCombobox
              valueRef={unitRef}
              selectedUnit={unitDetail}
              onChange={(ref, u) => {
                setUnitRef(ref);
                setUnitDetail(u);
              }}
              slotAvailability={slotAvailabilityPayload}
            />
            <p className="text-xs text-stone-500">
              Lists bookable org units like customer explore: AVAILABLE, hourly bookable, fits open hours and minimum
              duration, and not already booked for overlapping slots on this date.
            </p>
            <p
              className={`text-xs ${occupancyLoading && requestedSlots.length > 0 ? "text-amber-900" : "invisible"}`}
              aria-hidden={!(occupancyLoading && requestedSlots.length > 0)}
            >
              Loading same-day bookings to hide conflicting slots…
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="price">Total price</Label>
              <Input
                id="price"
                type="number"
                min={0}
                step="0.01"
                value={totalPrice}
                onChange={(e) => setTotalPrice(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ccy">Currency</Label>
              <Input id="ccy" value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())} />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Creating…" : "Create booking"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
