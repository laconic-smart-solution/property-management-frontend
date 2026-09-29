import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useForm, useFormState } from "react-hook-form";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  MessageSquare,
  Ruler,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Button, cn, Form, FormDateInput, Label } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { UnitImageHeroDialog } from "@customer-app/features/explore/components/UnitImageHeroDialog";
import { ConfirmAlertDialog } from "@customer-app/components/ConfirmAlertDialog";
import {
  useExploreSpace,
  useExploreUnitImageStoredKeys,
} from "@customer-app/shared/queries/customer-explore.query";
import {
  defaultGuestBookingIsoDate,
  minBookableGuestDay,
  validateGuestBookableIsoDate,
} from "@customer-app/features/booking/lib/customer-guest-booking-date";
import { useSubmitCustomerBooking } from "@customer-app/shared/queries/customer-booking.query";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import {
  buildCustomerReturnUrl,
  customerSignInUrl,
} from "@customer-app/shared/lib/auth-actions";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
import { UnitHoldingDepositRequestForm } from "@customer-app/features/holding-deposits/components/UnitHoldingDepositRequestForm";
import {
  EXPLORE_BOOKING_VAT_PERCENT,
  exploreBookingTotalThb,
  exploreBookingTaxableAmountBeforeVatThb,
  exploreBookingVatFromInclusiveThb,
  exploreListedHourlyThb,
} from "@customer-app/features/explore/lib/explore-price-rounding";

// ── Helpers ─────────────────────────────────────────────────────────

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

/** Parse value from `<input type="time">` (HH:mm or HH:mm:ss). */
function parseTimeInput(v: string): number | null {
  const t = v.trim();
  if (!t) return null;
  const [hStr, mStr] = t.split(":");
  if (hStr == null || mStr == null) return null;
  const h = Number(hStr);
  const m = Number(mStr.slice(0, 2));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function snapStartToGrid(
  minutes: number,
  windowStart: number,
  windowEnd: number,
  step: number,
): number {
  const hi = windowEnd - step;
  const clamped = Math.max(windowStart, Math.min(minutes, hi));
  const steps = Math.round((clamped - windowStart) / step);
  return Math.max(windowStart, Math.min(windowStart + steps * step, hi));
}

function snapEndToGrid(
  minutes: number,
  start: number,
  windowEnd: number,
  step: number,
): number {
  const lo = start + step;
  const clamped = Math.max(lo, Math.min(minutes, windowEnd));
  const steps = Math.round((clamped - start) / step);
  return Math.max(lo, Math.min(start + steps * step, windowEnd));
}

function formatDuration(minutes: number): string {
  if (minutes <= 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} hr${h > 1 ? "s" : ""}`;
  return `${h} hr${h > 1 ? "s" : ""} ${m} min`;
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

/** Display normalize for catalog typos (e.g. Stardard -> Standard). */
function displayUnitTypeLabel(raw: string | undefined): string {
  const t = (raw ?? "").trim().replace(/_/g, " ");
  if (!t) return "";
  return t.replace(/\bStardard\b/gi, "Standard");
}

// ── Component ───────────────────────────────────────────────────────

export function SpaceDetailPage() {
  const { orgHref } = useCustomerOrganization();
  const navigate = useNavigate();
  const { unitId } = useParams();
  const session = useAuthSession();

  // Queries
  const spaceQuery = useExploreSpace(unitId);
  const unitImagesQuery = useExploreUnitImageStoredKeys(unitId);
  const submitBookingMutation = useSubmitCustomerBooking();
  const unit = spaceQuery.data ?? null;
  const unitImageStoredKeys = unitImagesQuery.data ?? [];
  const loading = spaceQuery.isPending || unitImagesQuery.isPending;
  const error =
    (spaceQuery.isError && extractApiErrorMessage(spaceQuery.error)) ||
    (unitImagesQuery.isError &&
      extractApiErrorMessage(unitImagesQuery.error)) ||
    null;

  // Booking form
  const bookingDateForm = useForm<{ bookingDate: string }>({
    defaultValues: { bookingDate: defaultGuestBookingIsoDate() },
    mode: "onChange",
  });
  const { reset: resetBookingDateForm } = bookingDateForm;
  const selectedDate = bookingDateForm.watch("bookingDate");
  const { errors: bookingDateErrors } = useFormState({
    control: bookingDateForm.control,
  });

  // Time range state
  const [startMinutes, setStartMinutes] = useState(0);
  const [endMinutes, setEndMinutes] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmBookingOpen, setConfirmBookingOpen] = useState(false);
  const [rentRequestOpen, setRentRequestOpen] = useState(false);

  // Derived values
  const current = unit;
  const slotSelectable = current?.availability !== "unavailable";
  const availableFromMinutes = toMinutes(current?.availableFromTime) ?? 9 * 60;
  const availableToMinutes = toMinutes(current?.availableToTime) ?? 18 * 60;
  const minDurationMinutes = Math.max(
    1,
    Math.round(((current?.minimumReservationTimeHours ?? 1) || 1) * 60),
  );
  const hasValidWindow =
    availableToMinutes - availableFromMinutes >= minDurationMinutes;
  const selectedDuration =
    endMinutes > startMinutes ? endMinutes - startMinutes : 0;
  const startTime = selectedDuration > 0 ? toHm(startMinutes) : "";
  const endTime = selectedDuration > 0 ? toHm(endMinutes) : "";
  const totalPayable =
    current != null
      ? exploreBookingTotalThb(current.pricePerMinute, selectedDuration)
      : 0;
  const amountBeforeVat = exploreBookingTaxableAmountBeforeVatThb(totalPayable);
  const vatAmount = exploreBookingVatFromInclusiveThb(totalPayable);
  const listedHourlyThb =
    current != null ? exploreListedHourlyThb(current.pricePerMinute) : 0;
  const isFullDaySelection =
    selectedDuration > 0 &&
    startMinutes === availableFromMinutes &&
    endMinutes === availableToMinutes;
  const listedDailyThb =
    isFullDaySelection && current?.pricePerDay != null && current.pricePerDay > 0
      ? current.pricePerDay
      : 0;

  const timeStepSeconds = minDurationMinutes * 60;

  // Duration error
  const durationTooShort =
    selectedDuration > 0 && selectedDuration < minDurationMinutes;

  const typeLabel = displayUnitTypeLabel(current?.type);
  const placeLine = [
    current?.projectName,
    current?.buildingName,
    current?.floorLabel,
    current?.cityName,
  ]
    .filter(Boolean)
    .join(" · ");

  const bookingConfirmDialogBody = useMemo(() => {
    if (!current || !selectedDate || selectedDuration <= 0) return null;
    const dateLabel = new Date(selectedDate).toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    const timeLabel = `${toAmPm(startMinutes)} – ${toAmPm(endMinutes)} (${formatDuration(selectedDuration)})`;
    return (
      <div className="space-y-4 text-foreground">
        <p className="text-base font-semibold leading-snug">{current.name}</p>

        <dl className="space-y-2.5 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Date</dt>
            <dd className="max-w-[min(100%,14rem)] text-right font-medium">{dateLabel}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Time</dt>
            <dd className="max-w-[min(100%,14rem)] text-right font-medium">{timeLabel}</dd>
          </div>
        </dl>

        <div className="space-y-2 rounded-xl border border-border/80 bg-muted/25 px-3.5 py-3 text-sm">
          <div className="flex justify-between gap-4 tabular-nums">
            <span className="text-muted-foreground">Before VAT</span>
            <span className="font-medium">฿{amountBeforeVat.toLocaleString()}</span>
          </div>
          <div className="flex justify-between gap-4 tabular-nums">
            <span className="text-muted-foreground">VAT ({EXPLORE_BOOKING_VAT_PERCENT}%)</span>
            <span className="font-medium">฿{vatAmount.toLocaleString()}</span>
          </div>
          <div className="flex justify-between gap-4 border-t border-dashed border-border/70 pt-2 tabular-nums">
            <span className="font-semibold">Total (incl. VAT)</span>
            <span className="text-base font-bold">
              ฿{totalPayable.toLocaleString()}
              <span className="ml-1 text-xs font-medium text-muted-foreground">THB</span>
            </span>
          </div>
        </div>

        {current.needApproval ? (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2.5 dark:border-amber-900/50 dark:bg-amber-950/35">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400" />
            <p className="text-left text-xs leading-relaxed text-amber-950 dark:text-amber-100/90">
              This space requires approval. You will be notified when it is confirmed; payment steps follow
              after that.
            </p>
          </div>
        ) : null}

        <div
          className="rounded-lg border border-amber-200/70 bg-amber-50/60 px-3 py-2.5 dark:border-amber-900/40 dark:bg-amber-950/25"
          role="note"
        >
          <div className="min-w-0 space-y-0.5 text-left text-xs leading-relaxed text-amber-950/90 dark:text-amber-100/85">
            <p className="font-medium">2-hour payment window</p>
            <p>
              If payment is not made within{" "}
              <span className="font-semibold">2 hours</span>, this booking will
              be cancelled automatically.
            </p>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">Continue with this booking?</p>
      </div>
    );
  }, [
    current,
    selectedDate,
    selectedDuration,
    startMinutes,
    endMinutes,
    amountBeforeVat,
    vatAmount,
    totalPayable,
  ]);

  // Init time range
  useEffect(() => {
    if (!hasValidWindow) {
      setStartMinutes(availableFromMinutes);
      setEndMinutes(availableFromMinutes);
      return;
    }
    setStartMinutes(availableFromMinutes);
    setEndMinutes(
      Math.min(availableToMinutes, availableFromMinutes + minDurationMinutes),
    );
  }, [
    unitId,
    availableFromMinutes,
    availableToMinutes,
    minDurationMinutes,
    hasValidWindow,
  ]);

  useEffect(() => {
    resetBookingDateForm({ bookingDate: defaultGuestBookingIsoDate() });
  }, [unitId, resetBookingDateForm]);

  useEffect(() => {
    setConfirmBookingOpen(false);
    setRentRequestOpen(false);
  }, [unitId]);

  async function onConfirmBookingClick() {
    if (!current) return;
    if (!session?.accessToken) {
      await submitBooking();
      return;
    }
    const dateOk = await bookingDateForm.trigger("bookingDate");
    if (!dateOk) {
      setSubmitError(null);
      return;
    }
    if (!hasValidWindow || !startTime || !endTime || selectedDuration <= 0) {
      setSubmitError("Please select a valid time range.");
      return;
    }
    if (durationTooShort) {
      setSubmitError("Please select a valid time range.");
      return;
    }
    if (selectedDuration % minDurationMinutes !== 0) {
      setSubmitError("Please select a valid time range.");
      return;
    }
    setSubmitError(null);
    setConfirmBookingOpen(true);
  }

  async function submitBooking() {
    if (!current) return;
    if (!session?.accessToken) {
      const returnPath =
        unitId != null && String(unitId).trim() !== ""
          ? orgHref(`explore/${unitId}`)
          : orgHref("explore/units");
      navigate(customerSignInUrl(buildCustomerReturnUrl(returnPath)));
      return;
    }
    const dateOk = await bookingDateForm.trigger("bookingDate");
    if (!dateOk) {
      setSubmitError(null);
      return;
    }
    if (!hasValidWindow || !startTime || !endTime || selectedDuration <= 0) {
      setSubmitError("Please select a valid time range.");
      return;
    }
    if (selectedDuration % minDurationMinutes !== 0) {
      setSubmitError("Please select a valid time range.");
      return;
    }
    const slots: string[] = [];
    for (
      let cursor = startMinutes;
      cursor < endMinutes;
      cursor += minDurationMinutes
    ) {
      slots.push(toHm(cursor));
    }
    setSubmitError(null);
    try {
      const created = await submitBookingMutation.mutateAsync({
        unitId: current.bookingUnitId || current.id,
        date: selectedDate || new Date().toISOString().slice(0, 10),
        slots,
        totalPrice: totalPayable,
        needApproval: current.needApproval,
        currencyCode: "THB",
      });
      navigate(orgHref(`bookings/${created.id}/confirmation`), {
        state: { booking: created },
      });
    } catch {
      /* handled by global error handler */
    }
  }

  // ── Loading ─────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="mx-auto max-w-[1200px] space-y-4 px-4 pb-8 sm:px-6">
        <div className="h-64 w-full animate-pulse rounded-2xl bg-muted" />
        <div className="h-6 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
        <div className="grid grid-cols-3 gap-3">
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  // ── Error ───────────────────────────────────────────────────────

  if (error || !current) {
    return (
      <div className="mx-auto flex max-w-sm flex-col items-center gap-4 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
          <MapPin className="size-5 text-muted-foreground" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Space not found
        </h2>
        <p className="text-sm text-muted-foreground">
          {error ?? "This space may have been removed or the link is invalid."}
        </p>
        <Button asChild variant="outline">
          <Link to={orgHref("explore/units")}>Back to Browse spaces</Link>
        </Button>
      </div>
    );
  }

  const bookCtaDisabled =
    submitBookingMutation.isPending ||
    !slotSelectable ||
    !!bookingDateErrors.bookingDate ||
    !hasValidWindow ||
    selectedDuration <= 0 ||
    durationTooShort;

  const bookCtaLabel = submitBookingMutation.isPending
    ? "Submitting…"
    : selectedDuration > 0
      ? session?.accessToken
        ? `Book this space — ฿${totalPayable.toLocaleString()}`
        : `Sign in to book — ฿${totalPayable.toLocaleString()}`
      : "Book this space";

  // ── Main content ────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-[1200px] space-y-5 px-4 pb-8 sm:px-6">
      {/* Back -> Browse spaces */}
      <Link
        to={orgHref("explore/units")}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-[#8B6520]"
      >
        <ArrowLeft className="size-4" />
        Browse spaces
      </Link>

      {/* ── Hero image ────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-2xl border border-border shadow-sm">
        <UnitImageHeroDialog
          imageStoredKeys={unitImageStoredKeys}
          spaceTitle={current.name}
          variant="gallery"
        />
      </div>

      {/* ── Header ────────────────────────────────────────────── */}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1",
              current.availability === "unavailable"
                ? "bg-destructive/10 text-destructive ring-destructive/20"
                : "bg-emerald-50 text-emerald-900 ring-emerald-200/80",
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                current.availability === "unavailable"
                  ? "bg-destructive"
                  : "bg-emerald-500",
              )}
            />
            {current.availability === "unavailable"
              ? "Unavailable"
              : current.availability === "limited"
                ? "Limited"
                : "Available"}
          </span>
          {typeLabel ? (
            <span className="inline-flex items-center rounded-full bg-[#FDF6EB] px-2.5 py-1 text-xs font-medium text-[#8B6520]">
              {typeLabel}
            </span>
          ) : null}
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {current.name}
        </h1>
        {placeLine ? (
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" />
            {placeLine}
          </p>
        ) : null}
      </div>

      {/* ── Sparse body: facts+location hug left; sticky book right ── */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.9fr)] lg:items-start">
        {/* LEFT — content-height only (no min-height / flex-grow void) */}
        <div className="min-w-0 space-y-4 self-start">
          {/* Key facts + Location as one compact band under the header */}
          <section
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
            aria-label="Key facts"
          >
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-sm">
              <div className="flex size-9 items-center justify-center rounded-lg bg-indigo-50">
                <Users className="size-4 text-indigo-600" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">{current.capacity}</p>
                <p className="text-[11px] text-muted-foreground">Capacity</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-sm">
              <div className="flex size-9 items-center justify-center rounded-lg bg-teal-50">
                <Ruler className="size-4 text-teal-600" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">{current.areaSqm}</p>
                <p className="text-[11px] text-muted-foreground">sqm</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-sm">
              <div className="flex size-9 items-center justify-center rounded-lg bg-[#FDF6EB]">
                <Clock className="size-4 text-[#8B6520]" />
              </div>
              <div>
                <p className="text-lg font-semibold tabular-nums text-foreground">
                  {listedHourlyThb > 0 ? `฿${listedHourlyThb.toLocaleString()}` : "—"}
                </p>
                <p className="text-[11px] text-muted-foreground">per hour</p>
              </div>
            </div>
          </section>

          {current.rentable && current.virtualOffice && current.virtualOfficeMaxSlots != null ? (
            <section className="rounded-2xl border border-sky-200/60 bg-card p-5 shadow-sm dark:border-sky-900/40">
              <h2 className="text-sm font-semibold text-foreground">Virtual office availability</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                This unit supports up to{" "}
                <span className="font-medium text-foreground">{current.virtualOfficeMaxSlots}</span>{" "}
                concurrent virtual addresses.{" "}
                <span className="font-medium text-foreground">
                  {current.virtualOfficeAvailableSlots ?? 0}
                </span>{" "}
                {current.virtualOfficeAvailableSlots === 1 ? "is" : "are"} available now.
              </p>
            </section>
          ) : null}

          {/* About, amenities, and house rules render when backed by real API fields. */}

          <section className="rounded-2xl border border-border bg-card shadow-sm">
            <div className="border-b border-border/60 px-5 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <MapPin className="size-3.5 text-muted-foreground" />
                Location
              </h2>
            </div>
            <dl className="divide-y divide-border/40 px-5">
              {[
                { label: "Project", value: current.projectName },
                { label: "Building", value: current.buildingName },
                { label: "Floor", value: current.floorLabel },
                ...(current.cityName || current.countryName
                  ? [
                      {
                        label: "City",
                        value: [current.cityName, current.countryName]
                          .filter(Boolean)
                          .join(", "),
                      },
                    ]
                  : []),
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 py-2.5 text-sm"
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right font-medium text-foreground">
                    {value || "—"}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {/* RIGHT sticky booking / rent rail */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          {current.bookable ? (
            <section className="overflow-hidden rounded-2xl border border-[#E7AE59]/35 bg-card shadow-md">
              <div className="h-1 w-full bg-gradient-to-r from-[#efb968] via-[#e7ae59] to-[#d9a04a]" />

              <div className="px-4 pt-4 pb-1 sm:px-5">
                <h2 className="text-base font-semibold text-foreground">Book this space</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Hourly booking · {toAmPm(availableFromMinutes)} – {toAmPm(availableToMinutes)} · Min{" "}
                  {formatMinBookingLabel(current.minimumReservationTimeHours)}
                </p>

                <div className="mt-3 flex items-baseline gap-1">
                  {listedHourlyThb > 0 ? (
                    <>
                      <span className="text-2xl font-bold tracking-tight text-foreground">
                        ฿{listedHourlyThb.toLocaleString()}
                      </span>
                      <span className="text-sm font-medium text-muted-foreground">/ hr</span>
                      <span className="ml-auto text-[11px] text-muted-foreground">incl. VAT</span>
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground">Rate unavailable</span>
                  )}
                </div>
              </div>

              <div className="space-y-3 px-4 py-3 sm:px-5">
                <Form {...bookingDateForm}>
                  <FormDateInput
                    form={bookingDateForm}
                    name="bookingDate"
                    label="Date"
                    required
                    placeholder="YYYY-MM-DD"
                    wrapperClassName="space-y-1.5"
                    labelClassName="text-xs font-medium text-muted-foreground"
                    rules={{ validate: validateGuestBookableIsoDate }}
                    disabledDate={{
                      before: minBookableGuestDay(),
                    }}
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
                        disabled={!slotSelectable || !hasValidWindow}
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
                              Math.min(next + minDurationMinutes, availableToMinutes),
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
                          "h-10 w-full min-w-0 rounded-lg border border-border bg-background py-2 pl-9 pr-2 text-sm font-medium tabular-nums text-foreground shadow-sm outline-none transition-[border-color,box-shadow]",
                          "focus-visible:border-[#C5A373] focus-visible:ring-2 focus-visible:ring-[#C5A373]/25",
                          "disabled:cursor-not-allowed disabled:opacity-50",
                        )}
                        aria-label="Start time"
                      />
                    </div>

                    <span className="shrink-0 text-sm text-muted-foreground" aria-hidden>
                      {"\u2192"}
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
                        disabled={!slotSelectable || !hasValidWindow}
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
                          "h-10 w-full min-w-0 rounded-lg border border-border bg-background py-2 pl-9 pr-2 text-sm font-medium tabular-nums text-foreground shadow-sm outline-none transition-[border-color,box-shadow]",
                          "focus-visible:border-[#C5A373] focus-visible:ring-2 focus-visible:ring-[#C5A373]/25",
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

                {current.needApproval ? (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/60 px-3.5 py-2.5">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber-600" />
                    <p className="text-xs leading-relaxed text-amber-900">
                      This space requires approval from property management. You&apos;ll be
                      notified once your booking is confirmed.
                    </p>
                  </div>
                ) : null}
              </div>

              <div className="border-t border-border/60 bg-muted/20 px-4 py-4 sm:px-5">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="size-3.5" />
                      Date
                    </span>
                    <span className="font-medium text-foreground">
                      {selectedDate
                        ? new Date(selectedDate).toLocaleDateString("en-GB", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "—"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Clock className="size-3.5" />
                      Time
                    </span>
                    <span className="font-medium text-foreground">
                      {selectedDuration > 0
                        ? `${toAmPm(startMinutes)} – ${toAmPm(endMinutes)} (${formatDuration(selectedDuration)})`
                        : "Select time"}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-2 text-muted-foreground">
                    <span>Rate</span>
                    <span className="text-right">
                      {listedDailyThb > 0 ? (
                        <>
                          <span className="block text-xs font-medium tabular-nums text-foreground">
                            ฿{listedDailyThb.toLocaleString()} / day
                          </span>
                          <span className="mt-0.5 block text-[0.65rem] font-normal leading-tight text-muted-foreground">
                            full-day selection · incl. VAT
                          </span>
                        </>
                      ) : listedHourlyThb > 0 ? (
                        <>
                          <span className="block text-xs font-medium tabular-nums text-foreground">
                            ฿{listedHourlyThb.toLocaleString()} / hr
                          </span>
                          <span className="mt-0.5 block text-[0.65rem] font-normal leading-tight text-muted-foreground">
                            incl. VAT
                          </span>
                        </>
                      ) : (
                        <span className="text-xs font-medium text-foreground">—</span>
                      )}
                    </span>
                  </div>

                  {selectedDuration > 0 ? (
                    <>
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>Before VAT</span>
                        <span className="tabular-nums font-medium text-foreground">
                          ฿{amountBeforeVat.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>VAT ({EXPLORE_BOOKING_VAT_PERCENT}%)</span>
                        <span className="tabular-nums font-medium text-foreground">
                          ฿{vatAmount.toLocaleString()}
                        </span>
                      </div>
                    </>
                  ) : null}

                  <div className="flex items-center justify-between border-t border-dashed border-border pt-3">
                    <span className="text-base font-semibold text-foreground">Total</span>
                    <span className="text-xl font-bold text-foreground">
                      ฿{totalPayable.toLocaleString()}
                      <span className="ml-1 text-xs font-medium text-muted-foreground">
                        THB
                      </span>
                    </span>
                  </div>
                </div>

                {/* Softened policy note — under price summary */}
                <p
                  className="mt-3 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11.5px] leading-relaxed text-amber-900/90 dark:border-amber-900/40 dark:bg-amber-950/25 dark:text-amber-100/85"
                  role="note"
                  aria-label="Payment and cancellation policy"
                >
                  {current.needApproval
                    ? "Approval may be required. "
                    : null}
                  Pay within 2 hours of confirming, or this hold cancels automatically.
                </p>

                {submitError ? (
                  <p className="mt-3 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                    {submitError}
                  </p>
                ) : null}

                <Button
                  className="mt-3 h-11 w-full bg-[#e7ae59] text-base font-semibold text-stone-900 hover:bg-[#D49A42]"
                  onClick={() => void onConfirmBookingClick()}
                  disabled={bookCtaDisabled}
                >
                  {bookCtaLabel}
                </Button>

                {current.rentable ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-2 h-9 w-full border-border bg-card text-sm font-semibold text-foreground hover:bg-muted/50"
                      onClick={() => setRentRequestOpen((open) => !open)}
                      aria-expanded={rentRequestOpen}
                    >
                      {rentRequestOpen ? "Hide rent request" : "Request to rent"}
                    </Button>
                    <p className="mt-1.5 text-center text-[10.5px] font-medium text-muted-foreground/80">
                      Longer-term hold via deposit — secondary only.
                    </p>
                  </>
                ) : null}
              </div>
            </section>
          ) : null}

          {/* Rent-only rail, or expanded rent under book */}
          {current.rentable && (!current.bookable || rentRequestOpen) ? (
            <div className="space-y-3">
              <UnitHoldingDepositRequestForm unit={current} />
              <section className="rounded-2xl border border-border bg-muted/40 p-4 shadow-sm">
                <h2 className="text-sm font-semibold text-foreground">Questions?</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Need help with terms or availability? Message the property team.
                </p>
                <Button asChild variant="outline" size="sm" className="mt-3 w-full gap-2">
                  <Link to={orgHref("messages")}>
                    <MessageSquare className="size-3.5 shrink-0" />
                    Open messages
                  </Link>
                </Button>
              </section>
            </div>
          ) : null}

          {!current.bookable && !current.rentable ? (
            <section className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground shadow-sm">
              Booking and rental are not available for this space right now.
            </section>
          ) : null}
        </aside>
      </div>

      <ConfirmAlertDialog
        open={confirmBookingOpen}
        onOpenChange={setConfirmBookingOpen}
        title="Confirm this booking?"
        description={bookingConfirmDialogBody ?? undefined}
        confirmLabel={`Confirm — ฿${totalPayable.toLocaleString()}`}
        cancelLabel="Go back"
        pending={submitBookingMutation.isPending}
        onConfirm={() => submitBooking()}
      />
    </div>
  );
}
