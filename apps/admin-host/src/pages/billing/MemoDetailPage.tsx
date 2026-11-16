import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button, Input, Label, Textarea, showToast } from "@repo/ui";
import { PageHeader } from "@/components/shell/PageHeader";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import {
  applyMemoCredit,
  cancelMemo,
  downloadMemoPdf,
  formatThb,
  getMemo,
  recordMemoSettlement,
  type MemoDetail,
} from "@/shared/api/lily-memo-api";

function todayIso(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function MemoDetailPage() {
  const { memoId: memoIdParam } = useParams<{ memoId: string }>();
  const memoId = Number(memoIdParam);
  const [memo, setMemo] = useState<MemoDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [targetInvoiceId, setTargetInvoiceId] = useState("");
  const [applyAmount, setApplyAmount] = useState("");
  const [applyNotes, setApplyNotes] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(todayIso());
  const [payMethod, setPayMethod] = useState("BANK_TRANSFER");
  const [payRef, setPayRef] = useState("");

  const load = useCallback(async () => {
    const data = await getMemo(memoId);
    setMemo(data);
    setApplyAmount(String(data.availableCredit ?? ""));
    setPayAmount(String(data.remainingSettlement ?? ""));
  }, [memoId]);

  useEffect(() => {
    if (!Number.isFinite(memoId) || memoId <= 0) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void load()
      .catch((e: unknown) => {
        if (!cancelled) {
          showToast.error({
            title: "Could not load memo",
            description: axiosErrorMessage(e, "Request failed"),
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [load, memoId]);

  async function run(action: () => Promise<void>, title: string) {
    setBusy(true);
    try {
      await action();
      await load();
      showToast.success({ title });
    } catch (e: unknown) {
      showToast.error({ title: "Request failed", description: axiosErrorMessage(e, "Request failed") });
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!memo) return <p className="text-sm text-destructive">Memo not found.</p>;

  const credit = memo.memoType === "CREDIT";
  const issued = (memo.status ?? "").toUpperCase() === "ISSUED";
  const draft = (memo.status ?? "").toUpperCase() === "DRAFT";
  const title = credit ? "Credit note" : "Debit note";
  const canApply = issued && credit && memo.settlementMode === "CARRY_FORWARD" && Number(memo.availableCredit) > 0;
  const canSettle =
    issued &&
    Number(memo.remainingSettlement) > 0 &&
    (memo.memoType === "DEBIT" || memo.settlementMode === "REFUND");

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Billing & Payment", to: "/billing" },
          { label: "Credit / debit notes", to: "/billing/memos" },
          { label: memo.memoNumber || `${title} #${memo.id}` },
        ]}
        title={memo.memoNumber || `${title} draft`}
        description={`${title} · ${memo.status} · ${memo.customerName || "—"}`}
        actions={
          <div className="flex flex-wrap gap-2">
            {draft ? (
              <Button asChild>
                <Link to={`/billing/memos/${memo.id}/edit`}>Edit draft</Link>
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={() => void downloadMemoPdf(memo.id, memo.memoNumber)}>
              PDF
            </Button>
            {memo.status !== "CANCELLED" ? (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  const reason = window.prompt("Cancel reason") ?? "";
                  void run(() => cancelMemo(memo.id, reason).then(() => undefined), "Memo cancelled");
                }}
              >
                Cancel
              </Button>
            ) : null}
          </div>
        }
      />
      <dl className="grid gap-2 text-sm sm:grid-cols-2 max-w-3xl">
        <div><dt className="text-muted-foreground">Invoice</dt><dd>
          {memo.taxInvoiceId != null ? (
            <Link className="hover:underline" to={`/billing/tax-invoice/${memo.taxInvoiceId}`}>
              {memo.taxInvoiceNumber || `#${memo.taxInvoiceId}`}
            </Link>
          ) : "—"}
        </dd></div>
        <div><dt className="text-muted-foreground">Receipt</dt><dd>{memo.receiptNumber || memo.receiptId || "—"}</dd></div>
        <div><dt className="text-muted-foreground">Memo date</dt><dd>{memo.memoDate || "—"}</dd></div>
        <div><dt className="text-muted-foreground">Original date</dt><dd>{memo.originalDocumentDate || "—"}</dd></div>
        <div><dt className="text-muted-foreground">Settlement</dt><dd>{memo.settlementMode || "Collected on this note"} · {memo.settlementStatus || "—"}</dd></div>
        <div><dt className="text-muted-foreground">Original amount</dt><dd className="font-mono">{formatThb(memo.originalGrandTotal)}</dd></div>
        <div><dt className="text-muted-foreground">Correct amount</dt><dd className="font-mono">{formatThb(memo.correctAmount)}</dd></div>
        <div><dt className="text-muted-foreground">{title} total</dt><dd className="font-mono">{formatThb(memo.grandTotal)}</dd></div>
        {credit && memo.settlementMode === "CARRY_FORWARD" ? (
          <div><dt className="text-muted-foreground">Credit still available</dt><dd className="font-mono">{formatThb(memo.availableCredit)}</dd></div>
        ) : (
          <div><dt className="text-muted-foreground">Remaining to settle</dt><dd className="font-mono">{formatThb(memo.remainingSettlement)}</dd></div>
        )}
      </dl>
      <p className="max-w-3xl text-sm"><span className="text-muted-foreground">Reason. </span>{memo.reasonText || "—"}</p>
      <div className="overflow-x-auto rounded-xl border max-w-4xl">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left">
            <tr>
              <th className="px-3 py-2">Description</th>
              <th className="px-3 py-2 text-right">Qty</th>
              <th className="px-3 py-2">Unit</th>
              <th className="px-3 py-2 text-right">Price</th>
              <th className="px-3 py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {memo.lines.map((line) => (
              <tr key={line.id ?? line.lineNo} className="border-t">
                <td className="px-3 py-2">{line.description}</td>
                <td className="px-3 py-2 text-right">{line.quantity}</td>
                <td className="px-3 py-2">{line.unit}</td>
                <td className="px-3 py-2 text-right font-mono">{formatThb(line.unitPrice)}</td>
                <td className="px-3 py-2 text-right font-mono">{formatThb(line.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canApply ? (
        <form
          className="max-w-md space-y-3 rounded-xl border p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void run(
              () =>
                applyMemoCredit(memo.id, {
                  taxInvoiceId: Number(targetInvoiceId),
                  amount: Number(applyAmount),
                  notes: applyNotes,
                  autoMarkPaid: true,
                }).then(() => undefined),
              "Credit applied",
            );
          }}
        >
          <h2 className="font-medium">Apply to a later invoice</h2>
          <div className="space-y-1.5">
            <Label htmlFor="target-invoice">Invoice id</Label>
            <Input id="target-invoice" value={targetInvoiceId} onChange={(e) => setTargetInvoiceId(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="apply-amount">Amount</Label>
            <Input id="apply-amount" value={applyAmount} onChange={(e) => setApplyAmount(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="apply-notes">Notes</Label>
            <Textarea id="apply-notes" value={applyNotes} onChange={(e) => setApplyNotes(e.target.value)} rows={2} />
          </div>
          <Button type="submit" disabled={busy}>Apply credit</Button>
        </form>
      ) : null}

      {canSettle ? (
        <form
          className="max-w-md space-y-3 rounded-xl border p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void run(
              () =>
                recordMemoSettlement(memo.id, {
                  amount: Number(payAmount),
                  paymentDate: payDate,
                  paymentMethod: payMethod,
                  referenceNumber: payRef,
                }).then(() => undefined),
              credit ? "Refund recorded" : "Payment recorded",
            );
          }}
        >
          <h2 className="font-medium">{credit ? "Record refund" : "Record payment"}</h2>
          <div className="space-y-1.5">
            <Label htmlFor="pay-amount">Amount</Label>
            <Input id="pay-amount" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pay-date">Date</Label>
            <Input id="pay-date" type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pay-method">Method</Label>
            <Input id="pay-method" value={payMethod} onChange={(e) => setPayMethod(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pay-ref">Reference</Label>
            <Input id="pay-ref" value={payRef} onChange={(e) => setPayRef(e.target.value)} />
          </div>
          <Button type="submit" disabled={busy}>{credit ? "Record refund" : "Record payment"}</Button>
        </form>
      ) : null}

      {memo.applications.length > 0 ? (
        <div className="max-w-3xl">
          <h2 className="mb-2 font-medium">Applied to invoices</h2>
          <ul className="space-y-1 text-sm">
            {memo.applications.map((row) => (
              <li key={row.id}>
                <Link className="hover:underline" to={`/billing/tax-invoice/${row.taxInvoiceId}`}>
                  {row.taxInvoiceNumber || `Invoice #${row.taxInvoiceId}`}
                </Link>
                {" · "}{formatThb(row.amount)} · {row.appliedDate}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {memo.settlements.length > 0 ? (
        <div className="max-w-3xl">
          <h2 className="mb-2 font-medium">{credit ? "Refunds" : "Payments"}</h2>
          <ul className="space-y-1 text-sm">
            {memo.settlements.map((row) => (
              <li key={row.id}>
                {formatThb(row.amount)} · {row.paymentDate} · {row.paymentMethod || row.trxKind}
                {row.referenceNumber ? ` · ${row.referenceNumber}` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
