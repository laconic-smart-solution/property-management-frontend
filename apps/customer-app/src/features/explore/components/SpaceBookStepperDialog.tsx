import { useEffect, useMemo, useState } from "react";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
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

type SpaceBookStepperDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unit: ExploreSpace;
  pending: boolean;
  onConfirm: (input: {
    date: string;
    slots: string[];
    totalPrice: number;
  }) => Promise<CustomerBooking>;
};

export function SpaceBookStepperDialog({
  open,
  onOpenChange,
  unit,
  pending,
  onConfirm,
}: SpaceBookStepperDialogProps) {
  const { orgHref } = useCustomerOrganization();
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
    if (!open) return;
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
    open,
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
      return;
    }
  }

  async function handleConfirm() {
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
          "inline-flex size-7 items-center justify-center rounded-full text-xs font-bold",
          done || current
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground",
        )}
      >
        {done ? <Check className="size-3.5 stroke-[3]" /> : n}
      </span>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(92vh,44rem)] w-[calc(100%-1.5rem)] max-w-2xl flex-col gap-0 overflow-hidden p-0 ">
        <DialogHeader className="shrink-0 border-b border-border px-5 py-4 text-left">
          <DialogTitle>Book {unit.name}</DialogTitle>
          <DialogDescription>
            {step === 3
              ? "Your request has been sent. You can view it anytime in Bookings."
              : "Choose a date and time, then review the total before confirming."}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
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
            <StepperNav className="mb-6 flex w-full justify-between items-center">
              <StepperItem step={1} className="min-w-0 flex-1">
                <StepperTrigger
                  type="button"
                  disabled={step === 3}
                  className="flex w-full min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-1.5"
                >
                  {stepDot(1)}
                  <span className="text-xs font-medium">Date & time</span>
                </StepperTrigger>
              </StepperItem>
              <ArrowRight
                className="mx-1 size-5 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <StepperItem step={2} className="min-w-0 flex-1">
                <StepperTrigger
                  type="button"
                  disabled={step === 3}
                  className="flex w-full min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-1.5"
                >
                  {stepDot(2)}
                  <span className="text-xs font-medium">Review & pay</span>
                </StepperTrigger>
              </StepperItem>
              <ArrowRight
                className="mx-1 size-5 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <StepperItem step={3} className="min-w-0 flex-1">
                <StepperTrigger
                  type="button"
                  disabled={submitted == null}
                  className="flex w-full min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-1.5"
                >
                  {stepDot(3)}
                  <span className="text-xs font-medium">Submitted</span>
                </StepperTrigger>
              </StepperItem>
            </StepperNav>

            <StepperPanel>
              <StepperContent value={1} className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Book from tomorrow onward. Hours: {toAmPm(availableFromMinutes)} –{" "}
                  {toAmPm(availableToMinutes)} · min{" "}
                  {formatMinBookingLabel(unit.minimumReservationTimeHours)}
                </p>

                <div className="grid items-stretch gap-3 sm:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
                  <div className="rounded-xl border border-border bg-white p-2 dark:bg-card">
                    <Calendar
                      mode="single"
                      className="w-full bg-white p-0 [--cell-size:1.75rem] sm:[--cell-size:1.9rem] dark:bg-card"
                      classNames={{
                        root: "w-full bg-white dark:bg-card",
                        months: "relative flex w-full flex-col",
                        month: "flex w-full flex-col gap-2",
                        week: "mt-1 flex w-full",
                      }}
                      selected={calendarSelected}
                      onSelect={(day) => {
                        if (!day) return;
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
                        Set start and end in {formatMinBookingLabel(unit.minimumReservationTimeHours)} steps.
                      </p>
                    </div>

                    {hasValidWindow ? (
                      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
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
                          decrementDisabled={startMinutes <= availableFromMinutes}
                          incrementDisabled={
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
                            endMinutes <= startMinutes + minDurationMinutes
                          }
                          incrementDisabled={endMinutes >= availableToMinutes}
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
                          "mt-auto flex items-center justify-between rounded-lg px-3 py-2 text-xs",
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

        <DialogFooter className="shrink-0 gap-2 border-t border-border px-5 py-4 sm:justify-between">
          {step === 1 ? (
            <>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={goNext} disabled={!hasValidWindow} className="gap-1.5">
                Continue
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            </>
          ) : step === 2 ? (
            <>
              <Button type="button" variant="outline" onClick={() => setStep(1)} disabled={pending}>
                Back
              </Button>
              <Button
                type="button"
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                disabled={pending || !scheduleValid}
                onClick={() => void handleConfirm()}
              >
                {pending
                  ? "Submitting…"
                  : `Confirm — ฿${totalPayable.toLocaleString()}`}
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Done
              </Button>
              <Button asChild className="bg-[#E7AE59] text-white hover:bg-[#D49A42]">
                <Link to={orgHref("bookings")}>View my bookings</Link>
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
      <div className="flex items-center gap-1 rounded-lg border border-border bg-white px-1 py-1 dark:bg-background">
        <button
          type="button"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30"
          onClick={onDecrement}
          disabled={decrementDisabled}
          aria-label={`Earlier ${label.toLowerCase()}`}
        >
          <Minus className="size-3.5" />
        </button>
        <span className="min-w-0 flex-1 text-center text-sm font-semibold tabular-nums text-foreground">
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
          "flex size-14 items-center justify-center rounded-full",
          needsActionOrPayment
            ? "bg-orange-100 dark:bg-orange-950/50"
            : "bg-[#FDF6EB] dark:bg-[#E7AE59]/20",
        )}
      >
        <div
          className={cn(
            "flex size-10 items-center justify-center rounded-full",
            needsActionOrPayment ? "bg-orange-500" : "bg-[#E7AE59]",
          )}
        >
          {awaitingManagerApproval ? (
            <Clock className="size-5 text-white" strokeWidth={2.5} />
          ) : (
            <Check className="size-5 text-white" strokeWidth={3} />
          )}
        </div>
      </div>
      <h3 className="mt-4 text-lg font-bold text-foreground">{heroTitle}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
        {heroSubtitle}
      </p>
      <button
        type="button"
        onClick={() => void onCopy()}
        className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground"
      >
        <Hash className="size-3" />
        <span className="font-mono text-foreground">{ref}</span>
        <span className="h-3 w-px bg-border" />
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
        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Booking details
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-medium ring-1 ring-inset",
                isConfirmed
                  ? "bg-emerald-500/15 text-emerald-800 ring-emerald-500/25"
                  : "bg-orange-500/15 text-orange-800 ring-orange-500/25",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  isConfirmed ? "bg-emerald-500" : "bg-orange-500",
                )}
              />
              {customerStatusLabel(booking.status)}
            </span>
          </div>
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
              <MapPin className="size-4 text-muted-foreground" />
            </div>
            <div>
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
            <div className="grid sm:grid-cols-2 sm:divide-x sm:divide-border">
              <div className="flex items-start gap-2.5 p-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-primary/80" />
                <div>
                  <p className="text-[11px] text-muted-foreground">Start booking time</p>
                  <p className="text-sm font-semibold tabular-nums">
                    {scheduleWindow ? formatSlotHmAmPm(scheduleWindow.startHm) : "—"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 border-t border-border p-3 sm:border-t-0">
                <Timer className="mt-0.5 size-4 shrink-0 text-primary/80" />
                <div>
                  <p className="text-[11px] text-muted-foreground">End booking time</p>
                  <p className="text-sm font-semibold tabular-nums">
                    {scheduleWindow ? formatSlotHmAmPm(scheduleWindow.endHm) : "—"}
                  </p>
                </div>
              </div>
            </div>
            {durationLabel ? (
              <p className="border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground">Total duration:</span>{" "}
                {durationLabel}
              </p>
            ) : null}
          </div>
          <div className="flex items-baseline justify-between border-t border-dashed border-border pt-3">
            <span className="text-xs text-muted-foreground">Total amount</span>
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
