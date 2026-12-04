import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarClock,
  CalendarDays,
  FileDown,
  HandCoins,
  History,
  Plus,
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
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Skeleton,
  Textarea,
  cn,
  showToast,
} from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";

import { spacesHubHref } from "@customer-app/features/spaces/lib/spaces-hub";
import { formatLocalIsoDate } from "@customer-app/features/booking/lib/customer-guest-booking-date";
import { isoToLocalDate } from "@customer-app/features/explore/lib/space-booking-time";
import {
  useAddCustomerHoldingDepositExtension,
  useCustomerHoldingDepositDetail,
} from "@customer-app/shared/queries/customer-holding-deposit.query";
import { customerHoldingDepositService } from "@customer-app/shared/services/customer-holding-deposit.service";
import type { CustomerHoldingDepositPaymentMethod } from "@customer-app/shared/types/customer-holding-deposit.types";
import {
  canCustomerExtend,
  daysUntilHoldEnd,
  extensionsRemaining,
  formatBaht,
  formatHoldingDepositDate,
  holdingDepositLocationSubtitle,
  holdingDepositStatusBadgeClass,
  holdingDepositStatusLabel,
  holdingDepositUnitTitle,
} from "@customer-app/features/holding-deposits/lib/holding-deposit-view";

const QUICK_EXTEND_DAYS = [7, 14, 30] as const;

function parseRouteId(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/** `YYYY-MM-DD` of a hold end date (accepts full ISO timestamps). */
function toDateOnly(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 10) : "";
}

function addDaysIso(iso: string, days: number): string {
  const base = isoToLocalDate(toDateOnly(iso));
  if (!base) return "";
  base.setDate(base.getDate() + days);
  return formatLocalIsoDate(base);
}

function diffDaysIso(fromIso: string, toIso: string): number | null {
  const a = isoToLocalDate(toDateOnly(fromIso));
  const b = isoToLocalDate(toDateOnly(toIso));
  if (!a || !b) return null;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function HoldingDepositDetailPage() {
  const { agreementId: agreementIdParam } = useParams<{ agreementId: string }>();
  const agreementId = parseRouteId(agreementIdParam);
  const detailQ = useCustomerHoldingDepositDetail(agreementId);
  const extendMut = useAddCustomerHoldingDepositExtension();

  const [extendOpen, setExtendOpen] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [newHoldEndDate, setNewHoldEndDate] = useState("");
  const [extensionFeeAmount, setExtensionFeeAmount] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<CustomerHoldingDepositPaymentMethod>("BANK_TRANSFER");
  const [transferRef, setTransferRef] = useState("");
  const [notes, setNotes] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);

  const agreement = detailQ.data;
  const daysLeft = daysUntilHoldEnd(agreement?.holdEndDate);
  const showExtend = agreement != null && canCustomerExtend(agreement);
  const canPdf = agreement?.status === "ACTIVE";
  const extensions = useMemo(
    () => (agreement?.extensions ?? []).filter((e) => e != null),
    [agreement?.extensions],
  );

  const error = detailQ.isError ? extractApiErrorMessage(detailQ.error) : null;

  const currentEnd = toDateOnly(agreement?.holdEndDate);
  const minNewEnd = currentEnd ? addDaysIso(currentEnd, 1) : "";
  const minNewEndDate = minNewEnd ? isoToLocalDate(minNewEnd) : undefined;
  const addedDays =
    newHoldEndDate && currentEnd ? diffDaysIso(currentEnd, newHoldEndDate) : null;
  const hasFee = Number(extensionFeeAmount) > 0;

  async function onDownloadPdf() {
    if (!agreementId || !canPdf) return;
    setPdfLoading(true);
    try {
      const blob = await customerHoldingDepositService.getPdfBlob(agreementId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${agreement?.documentRef || `holding-deposit-${agreementId}`}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) {
      showToast.error({
        title: "Could not download PDF",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setPdfLoading(false);
    }
  }

  async function onSubmitExtension() {
    if (!agreementId || !newHoldEndDate.trim()) {
      showToast.error({ title: "Choose a new hold end date" });
      return;
    }
    try {
      await extendMut.mutateAsync({
        id: agreementId,
        body: {
          newHoldEndDate: newHoldEndDate.trim(),
          extensionFeeAmount: extensionFeeAmount ? Number(extensionFeeAmount) : null,
          extensionFeePaymentMethod: paymentMethod,
          extensionFeeTransferReference: transferRef.trim() || null,
          notes: notes.trim() || null,
        },
      });
      setExtendOpen(false);
      setNewHoldEndDate("");
      setExtensionFeeAmount("");
      setTransferRef("");
      setNotes("");
      showToast.success({
        title: "Extension requested",
        description: "Your hold period has been updated.",
      });
    } catch (e) {
      showToast.error({
        title: "Could not add extension",
        description: extractApiErrorMessage(e),
      });
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="-ml-2 h-9 gap-1.5 px-2 text-muted-foreground hover:text-foreground"
          asChild
        >
          <Link to={spacesHubHref("holds")}>
            <ArrowLeft className="size-4" aria-hidden />
            My Spaces
          </Link>
        </Button>
      </div>

      {detailQ.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : agreement ? (
        <>
          <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <div
              className="pointer-events-none absolute inset-0 bg-linear-to-br from-primary/[0.06] via-transparent to-transparent"
              aria-hidden
            />
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Holding deposit
                </p>
                <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  <HandCoins className="size-7 shrink-0 text-primary" aria-hidden />
                  {agreement.documentRef?.trim() || `Agreement #${agreement.id}`}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {holdingDepositUnitTitle(agreement)} ·{" "}
                  {holdingDepositLocationSubtitle(agreement)}
                </p>
              </div>
              <span
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset",
                  holdingDepositStatusBadgeClass(agreement.status),
                )}
              >
                {holdingDepositStatusLabel(agreement.status)}
              </span>
            </div>
          </header>

          {agreement.status === "ACTIVE" && daysLeft != null && daysLeft <= 3 ? (
            <div
              className={cn(
                "rounded-2xl border px-4 py-3 text-sm",
                daysLeft < 0
                  ? "border-destructive/30 bg-destructive/5 text-destructive"
                  : "border-brass/40 bg-brass-soft text-brass-ink",
              )}
            >
              <p className="font-medium">
                {daysLeft < 0
                  ? "Your hold period has ended"
                  : daysLeft === 0
                    ? "Your hold ends today"
                    : `Your hold ends in ${daysLeft} day(s)`}
              </p>
              {showExtend ? (
                <p className="mt-1 text-xs opacity-90">
                  You can request an extension ({extensionsRemaining(agreement)} remaining) to
                  keep this unit reserved longer.
                </p>
              ) : null}
            </div>
          ) : null}

          <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <CalendarClock className="size-4 text-primary" aria-hidden />
              Hold summary
            </h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Hold period</dt>
                <dd className="mt-0.5 text-sm">
                  {formatHoldingDepositDate(agreement.holdStartDate)} →{" "}
                  {formatHoldingDepositDate(agreement.holdEndDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Deposit paid</dt>
                <dd className="mt-0.5 text-sm font-semibold tabular-nums">
                  {formatBaht(agreement.depositAmount)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Agreement date</dt>
                <dd className="mt-0.5 text-sm">
                  {formatHoldingDepositDate(agreement.agreementDate)}
                </dd>
              </div>
              {agreement.maxExtensions != null ? (
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Extensions</dt>
                  <dd className="mt-0.5 text-sm">
                    {extensions.length} used · {extensionsRemaining(agreement)} left (max{" "}
                    {agreement.maxExtensions})
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="mt-5 flex flex-wrap gap-2">
              {canPdf ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  disabled={pdfLoading}
                  onClick={() => void onDownloadPdf()}
                >
                  <FileDown className="size-4" aria-hidden />
                  {pdfLoading ? "Downloading…" : "Download agreement PDF"}
                </Button>
              ) : null}
              {showExtend ? (
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setExtendOpen(true)}
                >
                  <Plus className="size-4" aria-hidden />
                  Extend hold
                </Button>
              ) : null}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <History className="size-4 text-primary" aria-hidden />
              Extension history
            </h2>
            {extensions.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No extensions yet.</p>
            ) : (
              <ol className="mt-4 space-y-4 border-l-2 border-primary/25 pl-5">
                {extensions.map((ext) => (
                  <li key={ext.id} className="relative text-sm">
                    <span
                      className="absolute -left-[1.6rem] top-1.5 size-2.5 rounded-full bg-primary ring-4 ring-card"
                      aria-hidden
                    />
                    <p className="font-medium text-foreground">
                      Extension {ext.extensionNumber ?? "—"}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      {formatHoldingDepositDate(ext.originalHoldEndDate)} →{" "}
                      {formatHoldingDepositDate(ext.newHoldEndDate)}
                      {ext.additionalDays != null ? ` (+${ext.additionalDays} days)` : null}
                    </p>
                    {ext.extensionFeeAmount != null ? (
                      <p className="mt-0.5 text-muted-foreground">
                        Fee {formatBaht(ext.extensionFeeAmount)}
                        {ext.extensionFeePaymentMethod
                          ? ` · ${ext.extensionFeePaymentMethod.replace(/_/g, " ")}`
                          : null}
                        {ext.extensionFeeTransferReference
                          ? ` · Ref ${ext.extensionFeeTransferReference}`
                          : null}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      ) : null}

      <Dialog open={extendOpen} onOpenChange={setExtendOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Extend your hold</DialogTitle>
            <DialogDescription>
              Your hold currently ends on {formatHoldingDepositDate(agreement?.holdEndDate)}.
              Pick a new end date — your property team may review payment details before the
              extension is final.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-5 py-1">
            <div className="grid gap-2">
              <Label>New hold end date</Label>
              <div className="flex flex-wrap gap-2">
                {QUICK_EXTEND_DAYS.map((n) => {
                  const iso = currentEnd ? addDaysIso(currentEnd, n) : "";
                  return (
                    <Button
                      key={n}
                      type="button"
                      size="sm"
                      variant={newHoldEndDate === iso && iso ? "default" : "outline"}
                      className="rounded-full"
                      disabled={!iso}
                      onClick={() => setNewHoldEndDate(iso)}
                    >
                      +{n} days
                    </Button>
                  );
                })}
              </div>
              <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      "w-full justify-start gap-2 font-normal",
                      !newHoldEndDate && "text-muted-foreground",
                    )}
                  >
                    <CalendarDays className="size-4" aria-hidden />
                    {newHoldEndDate
                      ? formatHoldingDepositDate(newHoldEndDate)
                      : "Or pick a custom date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={newHoldEndDate ? isoToLocalDate(newHoldEndDate) : undefined}
                    defaultMonth={
                      (newHoldEndDate ? isoToLocalDate(newHoldEndDate) : undefined) ??
                      minNewEndDate
                    }
                    disabled={minNewEndDate ? { before: minNewEndDate } : undefined}
                    onSelect={(d) => {
                      if (d) {
                        setNewHoldEndDate(formatLocalIsoDate(d));
                        setDatePickerOpen(false);
                      }
                    }}
                  />
                </PopoverContent>
              </Popover>
              {addedDays != null && addedDays > 0 ? (
                <p className="text-xs font-medium text-primary">
                  Adds {addedDays} day{addedDays === 1 ? "" : "s"} to your hold.
                </p>
              ) : null}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="extension-fee">Extension fee paid (optional)</Label>
              <Input
                id="extension-fee"
                type="number"
                min={0}
                step="0.01"
                placeholder="0"
                value={extensionFeeAmount}
                onChange={(e) => setExtensionFeeAmount(e.target.value)}
              />
            </div>

            {hasFee ? (
              <div className="grid gap-4 rounded-xl border border-border bg-muted/20 p-4">
                <div className="grid gap-2">
                  <Label htmlFor="payment-method">Payment method</Label>
                  <select
                    id="payment-method"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as CustomerHoldingDepositPaymentMethod)
                    }
                  >
                    <option value="BANK_TRANSFER">Bank transfer</option>
                    <option value="CASH">Cash</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                {paymentMethod === "BANK_TRANSFER" ? (
                  <div className="grid gap-2">
                    <Label htmlFor="transfer-ref">Transfer reference</Label>
                    <Input
                      id="transfer-ref"
                      value={transferRef}
                      onChange={(e) => setTransferRef(e.target.value)}
                      placeholder="e.g. slip or transaction ID"
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="grid gap-2">
              <Label htmlFor="extend-notes">Notes (optional)</Label>
              <Textarea
                id="extend-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Anything we should know"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setExtendOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={extendMut.isPending || !newHoldEndDate}
              onClick={() => void onSubmitExtension()}
            >
              {extendMut.isPending ? "Submitting…" : "Submit extension"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
