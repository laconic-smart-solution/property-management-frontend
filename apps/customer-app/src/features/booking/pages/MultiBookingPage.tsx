import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarDays, Check, Clock, Trash2 } from "lucide-react";
import { Button, Calendar, Input, Label, Popover, PopoverContent, PopoverTrigger, cn, showToast } from "@repo/ui";
import type { CustomerBooking } from "@repo/booking-reservation";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import { appHref } from "@customer-app/shared/lib/app-href";
import { customerBookingService } from "@customer-app/shared/services/customer-booking.service";
import { useExploreSpace } from "@customer-app/shared/queries/customer-explore.query";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { useQueryClient } from "@tanstack/react-query";
import { MultiBookingSpaceGrid } from "@customer-app/features/booking/components/MultiBookingSpaceGrid";
import { EXPLORE_BOOKING_VAT_PERCENT } from "@customer-app/features/explore/lib/explore-price-rounding";
import { formatDuration, toAmPm } from "@customer-app/features/explore/lib/space-booking-time";
import type { ExploreSpace } from "@customer-app/features/explore/lib/explore-spaces";
import {
  customerStatusLabel,
  formatBookingDateLabel,
  formatSlotsRangeAmPm,
} from "@customer-app/features/booking/lib/customer-booking-display";
import {
  defaultGuestBookingIsoDate,
  formatLocalIsoDate,
  minBookableGuestDay,
  validateGuestBookableIsoDate,
} from "@customer-app/features/booking/lib/customer-guest-booking-date";
import { isoToLocalDate } from "@customer-app/features/explore/lib/space-booking-time";
import { ExploreViewSwitcher } from "@customer-app/features/explore/components/ExploreViewSwitcher";
import {
  buildMultiBookingLine,
  exploreSpaceToMultiBookingUnit,
  formatLongDate,
  getDatesInRange,
  MULTI_BOOKING_MAX_DAYS,
  ticketItemKey,
  unitDisplayLabel,
  type MultiBookingTicketItem,
  type MultiBookingUnit,
} from "@customer-app/features/booking/lib/multi-booking";

const TIME_PRESETS = [
  { label: "Morning", start: "09:00", end: "13:00" },
  { label: "Afternoon", start: "13:00", end: "17:00" },
  { label: "Business", start: "09:00", end: "18:00" },
] as const;

export function MultiBookingPage() {
  const [searchParams] = useSearchParams();
  const qc = useQueryClient();
  const seedUnitId = searchParams.get("unitId")?.trim() || "";
  const seedSpaceQuery = useExploreSpace(seedUnitId || undefined);

  const [startDate, setStartDate] = useState(defaultGuestBookingIsoDate);
  const [endDate, setEndDate] = useState(defaultGuestBookingIsoDate);
  const [defaultStartTime, setDefaultStartTime] = useState("08:00");
  const [defaultEndTime, setDefaultEndTime] = useState("10:00");
  const [ticket, setTicket] = useState<MultiBookingTicketItem[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<CustomerBooking[]>([]);

  const dateList = useMemo(
    () => getDatesInRange(startDate, endDate),
    [startDate, endDate],
  );
  const dateListKey = dateList.join("|");

  useEffect(() => {
    setTicket((prev) => {
      if (prev.length === 0) return prev;
      const unitMap = new Map<number, MultiBookingUnit>();
      for (const item of prev) unitMap.set(item.unit.id, item.unit);
      const next: MultiBookingTicketItem[] = [];
      for (const date of dateList) {
        for (const unit of unitMap.values()) {
          const existing = prev.find(
            (row) => row.date === date && row.unit.id === unit.id,
          );
          next.push(
            existing ?? {
              key: ticketItemKey(date, unit.id),
              date,
              unit,
              startTime: defaultStartTime,
              endTime: defaultEndTime,
            },
          );
        }
      }
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateListKey]);

  useEffect(() => {
    const space = seedSpaceQuery.data;
    if (!space) return;
    const mapped = exploreSpaceToMultiBookingUnit(space);
    if (!mapped) return;
    setTicket((prev) => addOrRemoveUnit(prev, mapped, dateList, defaultStartTime, defaultEndTime, true));
    // Seed once when the space loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedSpaceQuery.data?.id]);

  const selectedUnitIds = useMemo(
    () => new Set(ticket.map((row) => row.unit.id)),
    [ticket],
  );

  const lines = useMemo(
    () =>
      ticket.map((row) =>
        buildMultiBookingLine({
          date: row.date,
          unit: row.unit,
          startTime: row.startTime,
          endTime: row.endTime,
        }),
      ),
    [ticket],
  );
  const validLines = lines.filter((l) => !l.error);
  const lineErrors = lines.filter((l) => l.error);
  const grandTotal = validLines.reduce((sum, l) => sum + l.totalPrice, 0);
  const beforeVat = validLines.reduce((sum, l) => sum + l.amountBeforeVat, 0);
  const vatAmount = validLines.reduce((sum, l) => sum + l.vatAmount, 0);
  const needsApproval = validLines.some((l) => l.unit.needApproval);

  function toggleSpace(space: ExploreSpace) {
    const mapped = exploreSpaceToMultiBookingUnit(space);
    if (!mapped) return;
    setTicket((prev) =>
      addOrRemoveUnit(prev, mapped, dateList, defaultStartTime, defaultEndTime, false),
    );
    setFormError(null);
  }

  function applyTimesToTicket() {
    setTicket((prev) =>
      prev.map((row) => ({
        ...row,
        startTime: defaultStartTime,
        endTime: defaultEndTime,
      })),
    );
  }

  async function handleConfirm() {
    const startErr = validateGuestBookableIsoDate(startDate);
    if (startErr !== true) {
      setFormError(startErr);
      return;
    }
    const endErr = validateGuestBookableIsoDate(endDate);
    if (endErr !== true) {
      setFormError(endErr);
      return;
    }
    if (endDate < startDate) {
      setFormError("End date must be on or after the start date.");
      return;
    }
    if (dateList.length >= MULTI_BOOKING_MAX_DAYS && endDate > (dateList[dateList.length - 1] ?? "")) {
      setFormError(`Choose at most ${MULTI_BOOKING_MAX_DAYS} days.`);
      return;
    }
    if (ticket.length === 0) {
      setFormError("Select at least one space.");
      return;
    }
    if (lineErrors.length > 0) {
      setFormError(lineErrors[0]?.error ?? "Fix the highlighted times.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    const succeeded: CustomerBooking[] = [];
    try {
      for (const line of validLines) {
        const booking = await customerBookingService.submitBooking({
          unitId: line.unit.bookingUnitId,
          date: line.date,
          slots: line.slots,
          totalPrice: line.totalPrice,
          needApproval: line.unit.needApproval,
          currencyCode: "THB",
        });
        succeeded.push(booking);
      }
      setCreated(succeeded);
      setTicket([]);
      void qc.invalidateQueries({ queryKey: customerKeys.bookings.all() });
      showToast.success({
        title:
          succeeded.length === 1
            ? "Booking submitted"
            : `${succeeded.length} bookings submitted`,
        description: "Open My bookings to track status and payment.",
      });
    } catch (error) {
      setFormError(
        succeeded.length > 0
          ? `${succeeded.length} of ${validLines.length} submitted. ${extractApiErrorMessage(error)}`
          : extractApiErrorMessage(error),
      );
      if (succeeded.length > 0) {
        void qc.invalidateQueries({ queryKey: customerKeys.bookings.all() });
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (created.length > 0) {
    return (
      <SubmittedDesk
        bookings={created}
        onNewTicket={() => {
          setCreated([]);
          setFormError(null);
        }}
      />
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col border-t border-border md:flex-row">
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex flex-col gap-3 border-b border-border p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                Multi-space booking
              </p>
              <h1 className="text-lg font-semibold tracking-tight">Book multiple spaces</h1>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <ExploreViewSwitcher active="multi" />
              <p className="text-[11px] text-muted-foreground">
                {dateList.length === 1 ? "Single day" : `${dateList.length} days`} · tap a tile to add
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            <Field label="Dates" className="col-span-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9 w-full justify-start gap-2 rounded-xl px-3 text-sm font-normal"
                  >
                    <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">
                      {startDate === endDate
                        ? formatLongDate(startDate)
                        : `${formatLongDate(startDate)} → ${formatLongDate(endDate)}`}
                    </span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-2">
                  <Calendar
                    mode="range"
                    numberOfMonths={1}
                    selected={{ from: isoToLocalDate(startDate), to: isoToLocalDate(endDate) }}
                    onSelect={(range: { from?: Date; to?: Date } | undefined) => {
                      if (!range?.from) return;
                      const fromIso = formatLocalIsoDate(range.from);
                      setStartDate(fromIso);
                      setEndDate(range.to ? formatLocalIsoDate(range.to) : fromIso);
                    }}
                    disabled={{ before: minBookableGuestDay() }}
                  />
                  <p className="px-2 pb-1 pt-0.5 text-[11px] text-muted-foreground">
                    Pick a start and end day (up to {MULTI_BOOKING_MAX_DAYS} days).
                  </p>
                </PopoverContent>
              </Popover>
            </Field>
            <Field label="Start time">
              <Input
                type="time"
                value={defaultStartTime}
                onChange={(e) => setDefaultStartTime(e.target.value)}
                className="h-9 rounded-xl"
              />
            </Field>
            <Field label="End time">
              <Input
                type="time"
                value={defaultEndTime}
                onChange={(e) => setDefaultEndTime(e.target.value)}
                className="h-9 rounded-xl"
              />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Time presets">
            <span className="mr-1 text-[11px] text-muted-foreground">Quick times</span>
            {TIME_PRESETS.map((p) => {
              const active = defaultStartTime === p.start && defaultEndTime === p.end;
              return (
                <button
                  key={p.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setDefaultStartTime(p.start);
                    setDefaultEndTime(p.end);
                  }}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {p.label} {p.start}–{p.end}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col p-4">
          <MultiBookingSpaceGrid
            selectedUnitIds={selectedUnitIds}
            onToggleSpace={toggleSpace}
          />
        </div>
      </section>

      <aside className="flex w-full flex-col border-t border-border bg-card/30 md:sticky md:top-16 md:h-[calc(100dvh-4rem)] md:w-[440px] md:shrink-0 md:self-start md:overflow-y-auto md:overscroll-contain md:border-t-0 md:border-l">
        <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <span className="text-[10px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              Booking summary
            </span>
            <span className="text-[11px] text-muted-foreground">
              {ticket.length} space booking{ticket.length === 1 ? "" : "s"}
            </span>
          </div>

          {ticket.length === 0 ? (
            <p className="rounded-xl border border-border bg-muted/20 p-3 text-center text-sm text-muted-foreground">
              No spaces selected yet — tap a space to add it.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {ticket.map((row) => {
                const line = lines.find((l) => l.key === row.key);
                return (
                  <div
                    key={row.key}
                    className={cn(
                      "flex flex-col gap-1.5 rounded-xl border border-border bg-muted/40 p-2.5",
                      line?.error && "border-destructive/40 bg-destructive/10",
                    )}
                  >
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] leading-snug font-medium">
                          {unitDisplayLabel(row.unit)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {formatLongDate(row.date)}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-background hover:text-foreground"
                        aria-label="Remove line"
                        onClick={() =>
                          setTicket((prev) => prev.filter((item) => item.key !== row.key))
                        }
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input
                        type="time"
                        value={row.startTime}
                        onChange={(e) =>
                          setTicket((prev) =>
                            prev.map((item) =>
                              item.key === row.key
                                ? { ...item, startTime: e.target.value }
                                : item,
                            ),
                          )
                        }
                        className="h-8 rounded-lg text-xs"
                      />
                      <Input
                        type="time"
                        value={row.endTime}
                        onChange={(e) =>
                          setTicket((prev) =>
                            prev.map((item) =>
                              item.key === row.key
                                ? { ...item, endTime: e.target.value }
                                : item,
                            ),
                          )
                        }
                        className="h-8 rounded-lg text-xs"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-muted-foreground">
                        {line && !line.error
                          ? `${toAmPm(line.startMinutes)} – ${toAmPm(line.endMinutes)} · ${formatDuration(line.durationMinutes)}`
                          : line?.error ?? "—"}
                      </span>
                      <span className="font-semibold">
                        {line && !line.error ? `฿${line.totalPrice.toLocaleString()}` : "—"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            disabled={ticket.length === 0}
            onClick={applyTimesToTicket}
          >
            Apply times to all spaces
          </Button>

          <div className="mt-auto flex flex-col gap-2 border-t border-border pt-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between tabular-nums">
                <span className="text-muted-foreground">Before VAT</span>
                <span>฿{beforeVat.toLocaleString()}</span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span className="text-muted-foreground">
                  VAT ({EXPLORE_BOOKING_VAT_PERCENT}%)
                </span>
                <span>฿{vatAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-semibold tabular-nums">
                <span>Total</span>
                <span>฿{grandTotal.toLocaleString()}</span>
              </div>
            </div>
            {formError ? (
              <p className="rounded-lg border border-destructive/20 bg-destructive/5 px-2 py-1.5 text-xs text-destructive">
                {formError}
              </p>
            ) : null}
            {needsApproval ? (
              <p className="text-[11px] text-muted-foreground">
                Some spaces need manager approval before payment.
              </p>
            ) : null}
            <Button
              type="button"
              className="h-11 bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={submitting || ticket.length === 0}
              onClick={() => void handleConfirm()}
            >
              {submitting
                ? "Submitting…"
                : ticket.length > 1
                  ? `Confirm ${ticket.length} bookings`
                  : "Confirm booking"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={submitting || ticket.length === 0}
              onClick={() => {
                setTicket([]);
                setFormError(null);
              }}
            >
              Clear selection
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1", className)}>
      <Label className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </Label>
      {children}
    </div>
  );
}

function SubmittedDesk({
  bookings,
  onNewTicket,
}: {
  bookings: CustomerBooking[];
  onNewTicket: () => void;
}) {
  const grouped = useMemo(() => {
    const map = new Map<string, CustomerBooking[]>();
    for (const b of bookings) {
      const list = map.get(b.booking_date) ?? [];
      list.push(b);
      map.set(b.booking_date, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [bookings]);

  const total = bookings.reduce((sum, b) => sum + (b.total_price || 0), 0);
  const pendingCount = bookings.filter(
    (b) => b.status === "PENDING_APPROVAL" || b.status === "APPROVED",
  ).length;

  return (
    <div className="flex min-h-0 flex-1 flex-col border-t border-border md:flex-row">
      <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto p-4 sm:p-6">
        <div className="mb-5 flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brass-soft">
            <div className="flex size-7 items-center justify-center rounded-full bg-primary">
              <Check className="size-3.5 text-primary-foreground" strokeWidth={3} />
            </div>
          </div>
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              Confirmation
            </p>
            <h1 className="text-xl font-semibold tracking-tight">
              {bookings.length === 1
                ? "Booking submitted"
                : `${bookings.length} bookings submitted`}
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {pendingCount > 0
                ? "Some spaces still need manager approval before payment."
                : "Track status, invoices, and changes from your bookings list."}
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {grouped.map(([date, rows]) => (
            <div key={date} className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">
                {formatBookingDateLabel(date) || formatLongDate(date)}
              </p>
              <div className="space-y-2">
                {rows.map((b) => {
                  const windowLabel = formatSlotsRangeAmPm(b.slots);
                  const title = b.unit_name?.trim() || `Unit ${b.unit_id}`;
                  return (
                    <Link
                      key={b.id}
                      to={appHref(`bookings/${b.id}`)}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-sm transition-colors hover:border-primary/40 hover:bg-muted/30"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{title}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                          {b.booking_reference || b.id}
                        </p>
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Clock className="size-3.5 shrink-0" />
                          {windowLabel || "—"}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span className="text-sm font-semibold tabular-nums">
                          ฿{b.total_price.toLocaleString()}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-medium",
                            b.status === "CONFIRMED"
                              ? "bg-teal-50 text-teal-900"
                              : b.status === "PENDING_APPROVAL"
                                ? "bg-orange-50 text-orange-900"
                                : "bg-amber-50 text-amber-900",
                          )}
                        >
                          {customerStatusLabel(b.status)}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <aside className="flex w-full flex-col border-t border-border bg-card/30 md:sticky md:top-16 md:h-[calc(100dvh-4rem)] md:w-[440px] md:shrink-0 md:self-start md:overflow-y-auto md:border-t-0 md:border-l">
        <div className="flex min-h-0 flex-1 flex-col gap-4 p-4">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <span className="text-[10px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              Summary
            </span>
            <span className="text-[11px] text-muted-foreground">
              {bookings.length} booking{bookings.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="space-y-2 rounded-2xl border border-border bg-card p-4 text-sm">
            <div className="flex justify-between tabular-nums">
              <span className="text-muted-foreground">Bookings</span>
              <span>{bookings.length}</span>
            </div>
            <div className="flex justify-between border-t border-dashed border-border pt-2 font-semibold tabular-nums">
              <span>Total</span>
              <span>฿{total.toLocaleString()}</span>
            </div>
          </div>
          <div className="mt-auto flex flex-col gap-2">
            <Button asChild className="h-11 bg-primary text-primary-foreground hover:bg-primary/90">
              <Link to={appHref("bookings")}>
                <CalendarDays className="mr-1.5 size-4" />
                View my bookings
              </Link>
            </Button>
            <Button type="button" variant="outline" onClick={onNewTicket}>
              Book more spaces
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}

function addOrRemoveUnit(
  prev: MultiBookingTicketItem[],
  unit: MultiBookingUnit,
  dateList: string[],
  startTime: string,
  endTime: string,
  forceAdd: boolean,
): MultiBookingTicketItem[] {
  const alreadyOnAll =
    dateList.length > 0 &&
    dateList.every((date) =>
      prev.some((row) => row.date === date && row.unit.id === unit.id),
    );
  if (alreadyOnAll && !forceAdd) {
    return prev.filter((row) => row.unit.id !== unit.id);
  }
  const next = [...prev];
  for (const date of dateList) {
    if (next.some((row) => row.date === date && row.unit.id === unit.id)) continue;
    next.push({
      key: ticketItemKey(date, unit.id),
      date,
      unit,
      startTime,
      endTime,
    });
  }
  return next;
}
