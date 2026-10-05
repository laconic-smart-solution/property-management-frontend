import { useEffect, useMemo, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Copy,
  Hash,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Timer,
} from "lucide-react";
import {
  Button,
  Calendar,
  Label,
  Stepper,
  StepperContent,
  StepperItem,
  StepperNav,
  StepperPanel,
  StepperTrigger,
  cn,
} from "@repo/ui";
import type { CustomerBooking } from "@repo/booking-reservation";
import type { ExploreSpace } from "@customer-app/features/explore/lib/explore-spaces";
import {
  customerStatusLabel,
  formatBookingDateLabel,
  formatSlotHmAmPm,
  resolveCustomerBookingTimeWindow,
} from "@customer-app/features/booking/lib/customer-booking-display";
import {
  EXPLORE_BOOKING_VAT_PERCENT,
  exploreBookingTaxableAmountBeforeVatThb,
  exploreBookingTotalThb,
  exploreBookingVatFromInclusiveThb,
  exploreListedHourlyThb,
} from "@customer-app/features/explore/lib/explore-price-rounding";
import {
  formatDuration,
  formatMinBookingLabel,
  isoToLocalDate,
  toAmPm,
  toHm,
  toMinutes,
} from "@customer-app/features/explore/lib/space-booking-time";
import {
  defaultGuestBookingIsoDate,
  formatLocalIsoDate,
  minBookableGuestDay,
  validateGuestBookableIsoDate,
} from "@customer-app/features/booking/lib/customer-guest-booking-date";

type SpaceBookStepperPanelProps = {
  unit: ExploreSpace;
  pending: boolean;
  signedIn: boolean;
  slotSelectable: boolean;
  onRequireSignIn: () => void;
  onConfirm: (input: {
    date: string;
    slots: string[];
    totalPrice: number;
  }) => Promise<CustomerBooking>;
};

export function SpaceBookStepperPanel({
  unit,
  pending,
  signedIn,
  slotSelectable,
  onRequireSignIn,
  onConfirm,
}: SpaceBookStepperPanelProps) {
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState<CustomerBooking | null>(null);
  const [copied, setCopied] = useState(false);
  const [selectedDate, setSelectedDate] = useState(defaultGuestBookingIsoDate());
  const [startMinutes, setStartMinutes] = useState(0);
  const [endMinutes, setEndMinutes] = useState(0);
  const [stepError, setStepError] = useState<string | null>(null);

  const availableFromMinutes = toMinutes(unit.availableFromTime) ?? 9 * 60;
  const availableToMinutes = toMinutes(unit.availableToTime) ?? 18 * 60;
  const minDurationMinutes = Math.max(
    1,
    Math.round(((unit.minimumReservationTimeHours ?? 1) || 1) * 60),
  );
  const hasValidWindow =
    availableToMinutes - availableFromMinutes >= minDurationMinutes;
  const selectedDuration =
    endMinutes > startMinutes ? endMinutes - startMinutes : 0;
  const durationTooShort =
    selectedDuration > 0 && selectedDuration < minDurationMinutes;
  const totalPayable = exploreBookingTotalThb(unit.pricePerMinute, selectedDuration);
  const amountBeforeVat = exploreBookingTaxableAmountBeforeVatThb(totalPayable);
  const vatAmount = exploreBookingVatFromInclusiveThb(totalPayable);
  const listedHourlyThb = exploreListedHourlyThb(unit.pricePerMinute);
  const isFullDaySelection =
    selectedDuration > 0 &&
    startMinutes === availableFromMinutes &&
    endMinutes === availableToMinutes;
  const listedDailyThb =
    isFullDaySelection && unit.pricePerDay != null && unit.pricePerDay > 0
      ? unit.pricePerDay
      : 0;

  const calendarSelected = isoToLocalDate(selectedDate);
  const dateError = validateGuestBookableIsoDate(selectedDate);

  useEffect(() => {
    setStep(1);
    setSubmitted(null);
    setCopied(false);
    setSelectedDate(defaultGuestBookingIsoDate());
    setStepError(null);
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
    unit.id,
    availableFromMinutes,
    availableToMinutes,
    minDurationMinutes,
    hasValidWindow,
  ]);

  const scheduleValid = useMemo(() => {
    if (dateError !== true) return false;
    if (!hasValidWindow || selectedDuration <= 0 || durationTooShort) return false;
    if (selectedDuration % minDurationMinutes !== 0) return false;
    return true;
  }, [
    dateError,
    durationTooShort,
    hasValidWindow,
    minDurationMinutes,
    selectedDuration,
  ]);

  function goNext() {
    if (!signedIn) {
      onRequireSignIn();
      return;
    }
    if (step === 1) {
      if (dateError !== true) {
        setStepError(typeof dateError === "string" ? dateError : "Pick a date.");
        return;
      }
      if (!scheduleValid) {
        setStepError("Please select a valid time range.");
        return;
      }
      setStepError(null);
      setStep(2);
    }
  }

  async function handleConfirm() {
    if (!signedIn) {
      onRequireSignIn();
      return;
    }
    if (!scheduleValid) {
      setStepError("Please select a valid time range.");
      setStep(1);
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
    setStepError(null);
    try {
      const created = await onConfirm({
        date: selectedDate,
        slots,
        totalPrice: totalPayable,
      });
      setSubmitted(created);
      setStep(3);
    } catch {
      /* parent / mutation handler shows the error */
    }
  }

  function stepDot(n: number) {
    const done = step > n;
    const current = step === n;
    return (
      <span
        className={cn(
          "inline-flex size-6 items-center justify-center rounded-full text-[11px] font-bold",
          done || current
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground",
        )}
      >
        {done ? <Check className="size-3 stroke-3" /> : n}
      </span>
    );
  }

  const formDisabled = !slotSelectable || pending;

  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-[#E7AE59]/35 bg-card shadow-md">
      <div className="h-1 w-full bg-linear-to-r from-[#efb968] via-[#e7ae59] to-[#d9a04a]" />
      <div className="border-b border-border px-4 py-4 sm:px-5">
        <h2 className="text-base font-semibold text-foreground">Book this space</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Min {formatMinBookingLabel(unit.minimumReservationTimeHours)} · incl. VAT
        </p>
        <div className="mt-2 flex items-baseline gap-1">
          {listedHourlyThb > 0 ? (
            <>
              <span className="text-2xl font-bold tracking-tight text-foreground">
                ฿{listedHourlyThb.toLocaleString()}
              </span>
              <span className="text-sm font-medium text-muted-foreground">/ hr</span>
            </>
          ) : (
            <span className="text-sm text-muted-foreground">Rate unavailable</span>
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 px-4 py-4 sm:px-5">
          <Stepper
            className="w-full"
            value={step}
            onValueChange={(v) => {
              if (step === 3) return;
              if (v === 3 && submitted == null) return;
              if (v === 2 && !scheduleValid) {
                goNext();
                return;
              }
              setStepError(null);
              setStep(v);
            }}
            orientation="horizontal"
          >
            <StepperNav className="mb-5 flex w-full items-start justify-between gap-1">
              <StepperItem step={1} className="min-w-0 flex-1">
                <StepperTrigger
                  type="button"
                  disabled={step === 3 || formDisabled}
                  className="flex w-full min-w-0 flex-col items-center gap-1 rounded-lg px-0.5 py-1"
                >
                  {stepDot(1)}
                  <span className="text-center text-[11px] font-medium leading-tight">
                    Date & time
                  </span>
                </StepperTrigger>
              </StepperItem>
              <ArrowRight
                className="mt-1.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <StepperItem step={2} className="min-w-0 flex-1">
                <StepperTrigger
                  type="button"
                  disabled={step === 3 || formDisabled}
                  className="flex w-full min-w-0 flex-col items-center gap-1 rounded-lg px-0.5 py-1"
                >
                  {stepDot(2)}
                  <span className="text-center text-[11px] font-medium leading-tight">
                    Review
                  </span>
                </StepperTrigger>
              </StepperItem>
              <ArrowRight
                className="mt-1.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <StepperItem step={3} className="min-w-0 flex-1">
                <StepperTrigger
                  type="button"
                  disabled={submitted == null}
                  className="flex w-full min-w-0 flex-col items-center gap-1 rounded-lg px-0.5 py-1"
                >
                  {stepDot(3)}
                  <span className="text-center text-[11px] font-medium leading-tight">
                    Submitted
                  </span>
                </StepperTrigger>
              </StepperItem>
            </StepperNav>

            <StepperPanel>
              <StepperContent value={1} className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Book from tomorrow onward. Hours: {toAmPm(availableFromMinutes)} –{" "}
                  {toAmPm(availableToMinutes)}
                </p>

                <div className="rounded-xl border border-border bg-white p-2 dark:bg-card">
                  <Calendar
                    mode="single"
                    className="w-full bg-white p-0 [--cell-size:1.7rem] dark:bg-card"
                    classNames={{
                      root: "w-full bg-white dark:bg-card",
                      months: "relative flex w-full flex-col",
                      month: "flex w-full flex-col gap-2",
                      week: "mt-1 flex w-full",
                    }}
                    selected={calendarSelected}
                    onSelect={(day) => {
                      if (!day || formDisabled) return;
                      setSelectedDate(formatLocalIsoDate(day));
                      setStepError(null);
                    }}
                    disabled={{ before: minBookableGuestDay() }}
                  />
                  {dateError !== true ? (
                    <p className="mt-2 px-1 text-xs text-destructive">{dateError}</p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-border bg-white p-3 dark:bg-card">
                  <div>
                    <Label className="text-xs font-medium text-muted-foreground">
                      Time range
                    </Label>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Steps of {formatMinBookingLabel(unit.minimumReservationTimeHours)}.
                    </p>
                  </div>

                  {hasValidWindow ? (
                    <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5">
                      <TimeStepperField
                        label="Start"
                        valueLabel={toAmPm(startMinutes)}
                        onDecrement={() => {
                          const next = Math.max(
                            availableFromMinutes,
                            startMinutes - minDurationMinutes,
                          );
                          setStartMinutes(next);
                          if (endMinutes < next + minDurationMinutes) {
                            setEndMinutes(
                              Math.min(next + minDurationMinutes, availableToMinutes),
                            );
                          }
                          setStepError(null);
                        }}
                        onIncrement={() => {
                          const maxStart = availableToMinutes - minDurationMinutes;
                          const next = Math.min(maxStart, startMinutes + minDurationMinutes);
                          setStartMinutes(next);
                          if (endMinutes < next + minDurationMinutes) {
                            setEndMinutes(
                              Math.min(next + minDurationMinutes, availableToMinutes),
                            );
                          }
                          setStepError(null);
                        }}
                        decrementDisabled={
                          formDisabled || startMinutes <= availableFromMinutes
                        }
                        incrementDisabled={
                          formDisabled ||
                          startMinutes >= availableToMinutes - minDurationMinutes
                        }
                      />
                      <span className="mb-3 text-sm text-muted-foreground" aria-hidden>
                        →
                      </span>
                      <TimeStepperField
                        label="End"
                        valueLabel={toAmPm(endMinutes)}
                        onDecrement={() => {
                          const next = Math.max(
                            startMinutes + minDurationMinutes,
                            endMinutes - minDurationMinutes,
                          );
                          setEndMinutes(next);
                          setStepError(null);
                        }}
                        onIncrement={() => {
                          const next = Math.min(
                            availableToMinutes,
                            endMinutes + minDurationMinutes,
                          );
                          setEndMinutes(next);
                          setStepError(null);
                        }}
                        decrementDisabled={
                          formDisabled ||
                          endMinutes <= startMinutes + minDurationMinutes
                        }
                        incrementDisabled={
                          formDisabled || endMinutes >= availableToMinutes
                        }
                      />
                    </div>
                  ) : (
                    <p className="text-xs text-destructive">
                      No available booking window for this unit.
                    </p>
                  )}

                  {selectedDuration > 0 ? (
                    <div
                      className={cn(
                        "flex items-center justify-between rounded-lg px-3 py-2 text-xs",
                        durationTooShort
                          ? "bg-destructive/10 text-destructive"
                          : "bg-muted/70 text-foreground",
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                        <Clock className="size-3.5" />
                        Duration
                      </span>
                      <span className="font-semibold">
                        {formatDuration(selectedDuration)}
                        {durationTooShort
                          ? ` (min ${formatDuration(minDurationMinutes)})`
                          : ""}
                      </span>
                    </div>
                  ) : null}
                </div>
              </StepperContent>

              <StepperContent value={2} className="space-y-4">
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Space</dt>
                    <dd className="text-right font-medium">{unit.name}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Date</dt>
                    <dd className="text-right font-medium">
                      {calendarSelected
                        ? calendarSelected.toLocaleDateString("en-GB", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : selectedDate}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Time</dt>
                    <dd className="text-right font-medium">
                      {selectedDuration > 0
                        ? `${toAmPm(startMinutes)} – ${toAmPm(endMinutes)} (${formatDuration(selectedDuration)})`
                        : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Rate</dt>
                    <dd className="text-right font-medium">
                      {listedDailyThb > 0
                        ? `฿${listedDailyThb.toLocaleString()} / day`
                        : listedHourlyThb > 0
                          ? `฿${listedHourlyThb.toLocaleString()} / hr`
                          : "—"}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-2 rounded-xl border border-border/80 bg-muted/25 px-3.5 py-3 text-sm">
                  <div className="flex justify-between gap-4 tabular-nums">
                    <span className="text-muted-foreground">Before VAT</span>
                    <span className="font-medium">฿{amountBeforeVat.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between gap-4 tabular-nums">
                    <span className="text-muted-foreground">
                      VAT ({EXPLORE_BOOKING_VAT_PERCENT}%)
                    </span>
                    <span className="font-medium">฿{vatAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-dashed border-border/70 pt-2 tabular-nums">
                    <span className="font-semibold">Total (incl. VAT)</span>
                    <span className="text-base font-bold">
                      ฿{totalPayable.toLocaleString()}
                      <span className="ml-1 text-xs font-medium text-muted-foreground">
                        THB
                      </span>
                    </span>
                  </div>
                </div>

                {unit.needApproval ? (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2.5">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber-700" />
                    <p className="text-xs leading-relaxed text-amber-950">
                      This space requires approval. Payment follows after confirmation.
                    </p>
                  </div>
                ) : null}

                <p
                  className="rounded-lg border border-amber-200/70 bg-amber-50/60 px-3 py-2.5 text-xs leading-relaxed text-amber-950/90"
                  role="note"
                >
                  If payment is not made within 2 hours, this booking is cancelled automatically.
                </p>
              </StepperContent>

              <StepperContent value={3} className="space-y-4">
                {submitted ? (
                  <BookingSubmittedPanel
                    booking={submitted}
                    unitName={unit.name}
                    copied={copied}
                    onCopy={async () => {
                      const ref = submitted.booking_reference || submitted.id;
                      await navigator.clipboard.writeText(String(ref));
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 2000);
                    }}
                  />
                ) : null}
              </StepperContent>
            </StepperPanel>
          </Stepper>

          {stepError ? (
            <p className="mt-3 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              {stepError}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 border-t border-border px-4 py-4 sm:px-5">
          {step === 1 ? (
            <Button
              type="button"
              className="h-11 w-full gap-1.5 bg-[#e7ae59] text-base font-semibold text-white hover:bg-[#D49A42]"
              onClick={goNext}
              disabled={!hasValidWindow || !slotSelectable}
            >
              {signedIn ? (
                <>
                  Continue
                  <ArrowRight className="size-4" aria-hidden />
                </>
              ) : (
                "Sign in to continue"
              )}
            </Button>
          ) : step === 2 ? (
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                className="h-11 w-full bg-primary text-base font-semibold text-primary-foreground hover:bg-primary/90"
                disabled={pending || !scheduleValid}
                onClick={() => void handleConfirm()}
              >
                {pending
                  ? "Submitting…"
                  : `Confirm — ฿${totalPayable.toLocaleString()}`}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setStep(1)}
                disabled={pending}
              >
                Back
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Button asChild className="h-11 w-full bg-[#E7AE59] text-white hover:bg-[#D49A42]">
                <Link to={appHref("bookings")}>View my bookings</Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => {
                  setSubmitted(null);
                  setStep(1);
                  setStepError(null);
                }}
              >
                Book another time
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function TimeStepperField({
  label,
  valueLabel,
  onDecrement,
  onIncrement,
  decrementDisabled,
  incrementDisabled,
}: {
  label: string;
  valueLabel: string;
  onDecrement: () => void;
  onIncrement: () => void;
  decrementDisabled: boolean;
  incrementDisabled: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-[11px] font-medium text-muted-foreground">{label}</p>
      <div className="flex items-center gap-0.5 rounded-lg border border-border bg-white px-0.5 py-1 dark:bg-background">
        <button
          type="button"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30"
          onClick={onDecrement}
          disabled={decrementDisabled}
          aria-label={`Earlier ${label.toLowerCase()}`}
        >
          <Minus className="size-3.5" />
        </button>
        <span className="min-w-0 flex-1 text-center text-xs font-semibold tabular-nums text-foreground sm:text-sm">
          {valueLabel}
        </span>
        <button
          type="button"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30"
          onClick={onIncrement}
          disabled={incrementDisabled}
          aria-label={`Later ${label.toLowerCase()}`}
        >
          <Plus className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

function BookingSubmittedPanel({
  booking,
  unitName,
  copied,
  onCopy,
}: {
  booking: CustomerBooking;
  unitName: string;
  copied: boolean;
  onCopy: () => Promise<void>;
}) {
  const ref = booking.booking_reference || booking.id;
  const awaitingManagerApproval = booking.status === "PENDING_APPROVAL";
  const isConfirmed = booking.status === "CONFIRMED";
  const needsActionOrPayment =
    awaitingManagerApproval || booking.status === "APPROVED";
  const scheduleWindow = resolveCustomerBookingTimeWindow(booking.slots, null);
  const durationLabel = scheduleWindow
    ? formatDuration(scheduleWindow.durationMinutes)
    : "";
  const heroTitle = awaitingManagerApproval
    ? "Booking submitted"
    : booking.status === "APPROVED"
      ? "Booking approved"
      : isConfirmed
        ? "You're all set!"
        : "Booking update";
  const heroSubtitle = awaitingManagerApproval
    ? "Waiting for property management to approve your booking. We'll notify you soon."
    : booking.status === "APPROVED"
      ? "Your booking is approved. Pay from your bookings list if an invoice is available."
      : isConfirmed
        ? "Your space is reserved. See you there!"
        : "See your bookings list for the latest status.";

  return (
    <div className="flex flex-col items-center text-center">
      <div
        className={cn(
          "flex size-12 items-center justify-center rounded-full",
          needsActionOrPayment
            ? "bg-orange-100 dark:bg-orange-950/50"
            : "bg-[#FDF6EB] dark:bg-[#E7AE59]/20",
        )}
      >
        <div
          className={cn(
            "flex size-8 items-center justify-center rounded-full",
            needsActionOrPayment ? "bg-orange-500" : "bg-[#E7AE59]",
          )}
        >
          {awaitingManagerApproval ? (
            <Clock className="size-4 text-white" strokeWidth={2.5} />
          ) : (
            <Check className="size-4 text-white" strokeWidth={3} />
          )}
        </div>
      </div>
      <h3 className="mt-3 text-base font-bold text-foreground">{heroTitle}</h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{heroSubtitle}</p>
      <button
        type="button"
        onClick={() => void onCopy()}
        className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground"
      >
        <Hash className="size-3" />
        <span className="truncate font-mono text-foreground">{ref}</span>
        {copied ? (
          <span className="flex items-center gap-1 text-[#B07D2E]">
            <Check className="size-3" />
            Copied
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <Copy className="size-3" />
            Copy
          </span>
        )}
      </button>

      <div className="mt-4 w-full overflow-hidden rounded-2xl border border-border bg-card text-left">
        <div
          className={cn(
            "h-1 w-full",
            needsActionOrPayment ? "bg-orange-400" : "bg-[#E7AE59]",
          )}
        />
        <div className="space-y-3 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Booking details
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset",
                isConfirmed
                  ? "bg-emerald-500/15 text-emerald-800 ring-emerald-500/25"
                  : "bg-orange-500/15 text-orange-800 ring-orange-500/25",
              )}
            >
              {customerStatusLabel(booking.status)}
            </span>
          </div>
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
              <MapPin className="size-4 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-muted-foreground">Unit</p>
              <p className="text-sm font-semibold">{unitName}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
              <CalendarDays className="size-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Date</p>
              <p className="text-sm font-semibold">
                {formatBookingDateLabel(booking.booking_date)}
              </p>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-muted/25">
            <div className="grid grid-cols-1 divide-y divide-border">
              <div className="flex items-start gap-2.5 p-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-primary/80" />
                <div>
                  <p className="text-[11px] text-muted-foreground">Start</p>
                  <p className="text-sm font-semibold tabular-nums">
                    {scheduleWindow ? formatSlotHmAmPm(scheduleWindow.startHm) : "—"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3">
                <Timer className="mt-0.5 size-4 shrink-0 text-primary/80" />
                <div>
                  <p className="text-[11px] text-muted-foreground">End</p>
                  <p className="text-sm font-semibold tabular-nums">
                    {scheduleWindow ? formatSlotHmAmPm(scheduleWindow.endHm) : "—"}
                  </p>
                </div>
              </div>
            </div>
            {durationLabel ? (
              <p className="border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground">Duration:</span>{" "}
                {durationLabel}
              </p>
            ) : null}
          </div>
          <div className="flex items-baseline justify-between border-t border-dashed border-border pt-3">
            <span className="text-xs text-muted-foreground">Total</span>
            <span className="text-lg font-bold">
              ฿{booking.total_price.toLocaleString()}
              <span className="ml-1.5 text-[11px] font-medium text-muted-foreground">
                {booking.currency_code}
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
