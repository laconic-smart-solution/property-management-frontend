import { useMemo, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarClock,
  FileDown,
  HandCoins,
  History,
  Plus,
} from "lucide-react";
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
  Skeleton,
  cn,
  showToast,
} from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";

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

function parseRouteId(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function minExtendDate(holdEndDate: string | null | undefined): string {
  if (!holdEndDate) return "";
  const d = new Date(holdEndDate.includes("T") ? holdEndDate : `${holdEndDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return holdEndDate;
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function HoldingDepositDetailPage() {  const { agreementId: agreementIdParam } = useParams<{ agreementId: string }>();
  const agreementId = parseRouteId(agreementIdParam);
  const detailQ = useCustomerHoldingDepositDetail(agreementId);
  const extendMut = useAddCustomerHoldingDepositExtension();

  const [extendOpen, setExtendOpen] = useState(false);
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="ghost" size="sm" className="gap-1.5" asChild>
          <Link to={appHref("holding-deposits")}>
            <ArrowLeft className="size-4" aria-hidden />
            Back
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
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-muted-foreground">Holding deposit</p>
              <h1 className="mt-1 flex items-center gap-2 text-2xl font-semibold tracking-tight">
                <HandCoins className="size-7 shrink-0 text-primary" aria-hidden />
                {agreement.documentRef?.trim() || `Agreement #${agreement.id}`}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {holdingDepositUnitTitle(agreement)} · {holdingDepositLocationSubtitle(agreement)}
              </p>
            </div>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset",
                holdingDepositStatusBadgeClass(agreement.status),
              )}
            >
              {holdingDepositStatusLabel(agreement.status)}
            </span>
          </div>

          {agreement.status === "ACTIVE" && daysLeft != null && daysLeft <= 3 ? (
            <div
              className={cn(
                "rounded-2xl border px-4 py-3 text-sm",
                daysLeft < 0
                  ? "border-red-200 bg-red-50 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-100"
                  : "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100",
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

          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <CalendarClock className="size-4 text-primary" aria-hidden />
              Hold summary
            </h2>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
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

          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <History className="size-4 text-primary" aria-hidden />
              Extension history
            </h2>
            {extensions.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No extensions yet.</p>
            ) : (
              <ol className="mt-4 space-y-3">
                {extensions.map((ext) => (
                  <li
                    key={ext.id}
                    className="relative rounded-xl border border-border/80 bg-muted/20 px-4 py-3 pl-8 text-sm"
                  >
                    <span
                      className="absolute left-3 top-4 size-2 rounded-full bg-primary"
                      aria-hidden
                    />
                    <p className="font-medium">
                      Extension {ext.extensionNumber ?? "—"}
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      {formatHoldingDepositDate(ext.originalHoldEndDate)} →{" "}
                      {formatHoldingDepositDate(ext.newHoldEndDate)}
                      {ext.additionalDays != null ? ` (+${ext.additionalDays} days)` : null}
                    </p>
                    {ext.extensionFeeAmount != null ? (
                      <p className="mt-1 text-muted-foreground">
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
              Choose a new end date after{" "}
              {formatHoldingDepositDate(agreement?.holdEndDate)}. Your property team may
              review payment details before the extension is final.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="new-hold-end">New hold end date</Label>
              <Input
                id="new-hold-end"
                type="date"
                min={minExtendDate(agreement?.holdEndDate)}
                value={newHoldEndDate}
                onChange={(e) => setNewHoldEndDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="extension-fee">Extension fee (optional)</Label>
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
            <div className="grid gap-2">
              <Label htmlFor="transfer-ref">Transfer reference</Label>
              <Input
                id="transfer-ref"
                value={transferRef}
                onChange={(e) => setTransferRef(e.target.value)}
                placeholder="e.g. slip or transaction ID"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="extend-notes">Notes (optional)</Label>
              <Input
                id="extend-notes"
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
