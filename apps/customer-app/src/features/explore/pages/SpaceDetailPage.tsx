import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useForm, useFormState } from "react-hook-form";
import { Button, Form, FormDateInput, Label, Slider } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { UnitImageHeroDialog } from "@customer-app/features/explore/components/UnitImageHeroDialog";
import {
  useExploreSpace,
  useExploreUnitImageUrls,
} from "@customer-app/shared/queries/customer-explore.query";
import { useSubmitCustomerBooking } from "@customer-app/shared/queries/customer-booking.query";

const amenities = [
  "Wi-Fi",
  "Whiteboard",
  "TV / Screen",
  "Power outlets",
  "Air conditioning",
  "Printer access",
] as const;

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

/** Strict ISO calendar date (YYYY-MM-DD), local midnight semantics for validation. */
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
  if (!ISO_DATE_FORMAT.test(raw)) {
    return "Use format YYYY-MM-DD";
  }
  const parsed = parseLocalIsoDate(raw);
  if (!parsed) return "Invalid date";
  const min = new Date();
  min.setHours(0, 0, 0, 0);
  const day = new Date(parsed);
  day.setHours(0, 0, 0, 0);
  if (day < min) return "Date must be today or later";
  return true;
}

export function SpaceDetailPage() {
  const navigate = useNavigate();
  const { unitId } = useParams();
  const [timeRange, setTimeRange] = useState<[number, number]>([0, 0]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitBookingMutation = useSubmitCustomerBooking();
  const spaceQuery = useExploreSpace(unitId);
  const unitImagesQuery = useExploreUnitImageUrls(unitId);
  const unit = spaceQuery.data ?? null;
  const unitImageUrls = unitImagesQuery.data ?? [];
  const loading = spaceQuery.isPending || unitImagesQuery.isPending;
  const error =
    (spaceQuery.isError && extractApiErrorMessage(spaceQuery.error)) ||
    (unitImagesQuery.isError &&
      extractApiErrorMessage(unitImagesQuery.error)) ||
    null;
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

  const current = unit;
  const slotSelectable = current?.availability !== "unavailable";
  const availableFromMinutes = toMinutes(current?.availableFromTime) ?? 9 * 60;
  const availableToMinutes = toMinutes(current?.availableToTime) ?? 18 * 60;
  const minDurationMinutes = Math.max(
    60,
    Math.round(((current?.minimumReservationTimeHours ?? 1) || 1) * 60),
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
  const total = Number(
    ((current?.pricePerMinute ?? 0) * selectedDurationMinutes).toFixed(2),
  );

  useEffect(() => {
    if (!hasValidWindow) {
      setTimeRange([availableFromMinutes, availableFromMinutes]);
      return;
    }
    setTimeRange([
      availableFromMinutes,
      Math.min(availableToMinutes, availableFromMinutes + minDurationMinutes),
    ]);
  }, [unitId, availableFromMinutes, availableToMinutes, minDurationMinutes]);

  async function submitBooking() {
    if (!current) return;
    const dateOk = await bookingDateForm.trigger("bookingDate");
    if (!dateOk) {
      setSubmitError(null);
      return;
    }
    if (!hasValidWindow || !startTime || !endTime || selectedDurationMinutes <= 0) {
      setSubmitError("Please select a valid time range.");
      return;
    }
    const start = selectedStartMinutes;
    const end = selectedEndMinutes;
    if (end <= start || selectedDurationMinutes % minDurationMinutes !== 0) {
      setSubmitError("Please select a valid time range.");
      return;
    }
    const slots: string[] = [];
    for (let cursor = start; cursor < end; cursor += minDurationMinutes) {
      slots.push(toHm(cursor));
    }
    setSubmitError(null);
    try {
      const created = await submitBookingMutation.mutateAsync({
        unitId: current.bookingUnitId || current.id,
        date: selectedDate || new Date().toISOString().slice(0, 10),
        slots,
        totalPrice: total,
        needApproval: current.needApproval,
        currencyCode: "THB",
      });
      navigate(`/bookings/${created.id}/confirmation`, {
        state: { booking: created },
      });
    } catch {
      /* API failure: CustomerQueryProvider default mutation onError (toast) */
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-muted-foreground">Loading space details…</p>
    );
  }
  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }
  if (!current) {
    return <p className="text-sm text-muted-foreground">Space not found.</p>;
  }

  return (
    <div className="space-y-6">
      <UnitImageHeroDialog imageUrls={unitImageUrls} spaceTitle={current.name} />
      <div>
        <h1 className="text-xl font-bold text-foreground">{current.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {current.projectName} · {current.buildingName} · {current.floorLabel}
        </p>
        <section className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Location and floor
          </h2>
          <dl className="mt-3 grid gap-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Floor</dt>
              <dd className="text-right font-medium text-foreground">
                {current.floorLabel}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Building</dt>
              <dd className="text-right font-medium text-foreground">
                {current.buildingName}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Project</dt>
              <dd className="text-right font-medium text-foreground">
                {current.projectName}
              </dd>
            </div>
            {current.cityName || current.countryName ? (
              <div className="flex justify-between gap-4 border-t border-border pt-2">
                <dt className="text-muted-foreground">City and country</dt>
                <dd className="text-right font-medium text-foreground">
                  {[current.cityName, current.countryName].filter(Boolean).join(", ")}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-lg font-semibold">👥 {current.capacity}</p>
            <p className="text-[10px] text-muted-foreground">Capacity</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-lg font-semibold">📐 {current.areaSqm}</p>
            <p className="text-[10px] text-muted-foreground">sqm</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-xs font-semibold leading-tight">
              {current.type}
            </p>
            <p className="text-[10px] text-muted-foreground">Type</p>
          </div>
        </div>
      </div>
      {/* <SpacePhotoPlaceholder
        className="h-32 w-full rounded-xl"
        label="Floor plan preview"
      /> */}
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Amenities</h2>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {amenities.map((amenity) => (
            <span
              key={amenity}
              className="inline-flex items-center rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-foreground"
            >
              {amenity}
            </span>
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-2 text-sm font-semibold">Availability</h2>
        <p className="text-xs text-muted-foreground">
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
                }}
                min={availableFromMinutes}
                max={availableToMinutes}
                step={minDurationMinutes}
                minStepsBetweenThumbs={1}
                disabled={!slotSelectable || !hasValidWindow}
              />
            </div>
          </div>
        </Form>
        <p className="mt-2 text-xs text-muted-foreground">
          Min duration: {current.minimumReservationTimeHours} hour(s) · Rate: ฿{" "}
          {current.pricePerMinute.toLocaleString()} / minute
        </p>
      </section>
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Book this space</h2>
        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Date</dt>
            <dd>{selectedDate}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Time</dt>
            <dd>
              {selectedDurationMinutes > 0
                ? `${toAmPm(selectedStartMinutes)} – ${toAmPm(selectedEndMinutes)}`
                : "Select time range"}
            </dd>
          </div>
          <div className="flex justify-between border-t border-border pt-2 font-semibold">
            <dt>Total</dt>
            <dd>฿ {total.toLocaleString()}</dd>
          </div>
          {current.needApproval ? (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Approval</dt>
              <dd>Required</dd>
            </div>
          ) : null}
        </dl>
        {submitError ? (
          <p className="mt-3 text-sm text-destructive">{submitError}</p>
        ) : null}
        <Button
          className="mt-4 w-full"
          onClick={() => void submitBooking()}
          disabled={
            submitBookingMutation.isPending ||
            !slotSelectable ||
            !!bookingDateErrors.bookingDate ||
            !hasValidWindow ||
            selectedDurationMinutes <= 0
          }
        >
          {submitBookingMutation.isPending ? "Submitting…" : "Confirm booking"}
        </Button>
      </div>
    </div>
  );
}
