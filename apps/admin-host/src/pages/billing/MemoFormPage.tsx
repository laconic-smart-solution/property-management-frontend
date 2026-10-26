import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Button, Input, Label, Textarea, showToast } from "@repo/ui";
import { PageHeader } from "@/components/shell/PageHeader";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import {
  formatThb,
  getMemo,
  issueMemo,
  moneyNumber,
  prefillMemo,
  saveMemoDraft,
  type MemoLine,
  type MemoPrefill,
  type MemoSaveBody,
  type MemoSettlementMode,
  type MemoType,
} from "@/shared/api/lily-memo-api";

type LineDraft = {
  key: string;
  lineNo: number;
  description: string;
  referenceInvoiceLineId: number | null;
  quantity: string;
  unit: string;
  unitPrice: string;
};

function todayIso(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function linesFrom(source: MemoLine[]): LineDraft[] {
  const rows = source.length > 0 ? source : [{ description: "", quantity: 1, unit: "job", unitPrice: 0 }];
  return rows.map((line, index) => ({
    key: `${line.referenceInvoiceLineId ?? "new"}-${index}`,
    lineNo: line.lineNo ?? index + 1,
    description: line.description ?? "",
    referenceInvoiceLineId: line.referenceInvoiceLineId ?? null,
    quantity: String(line.quantity ?? 1),
    unit: line.unit ?? "",
    unitPrice: String(line.unitPrice ?? 0),
  }));
}

export function MemoFormPage() {
  const { memoId: memoIdParam } = useParams<{ memoId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const draftId = Number(memoIdParam);
  const editing = Number.isFinite(draftId) && draftId > 0;
  const queryType = searchParams.get("type") === "DEBIT" ? "DEBIT" : "CREDIT";
  const queryInvoiceId = Number(searchParams.get("taxInvoiceId"));

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prefill, setPrefill] = useState<MemoPrefill | null>(null);
  const [taxInvoiceId, setTaxInvoiceId] = useState<number | null>(null);
  const [memoType, setMemoType] = useState<MemoType>(queryType);
  const [memoDate, setMemoDate] = useState(todayIso());
  const [settlementMode, setSettlementMode] = useState<MemoSettlementMode>("CARRY_FORWARD");
  const [reasonText, setReasonText] = useState("");
  const [vatEnabled, setVatEnabled] = useState(false);
  const [vatPercent, setVatPercent] = useState("0");
  const [lines, setLines] = useState<LineDraft[]>([]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        if (editing) {
          const memo = await getMemo(draftId);
          if (cancelled) return;
          if ((memo.status ?? "").toUpperCase() !== "DRAFT") {
            navigate(`/billing/memos/${draftId}`, { replace: true });
            return;
          }
          const type = memo.memoType === "DEBIT" ? "DEBIT" : "CREDIT";
          const filled = await prefillMemo(memo.taxInvoiceId ?? 0, type);
          if (cancelled) return;
          setPrefill(filled);
          setTaxInvoiceId(memo.taxInvoiceId);
          setMemoType(type);
          setMemoDate(memo.memoDate ?? todayIso());
          setSettlementMode(memo.settlementMode === "REFUND" ? "REFUND" : "CARRY_FORWARD");
          setReasonText(memo.reasonText ?? "");
          setVatEnabled(Boolean(memo.vatEnabled));
          setVatPercent(String(memo.vatPercent ?? 0));
          setLines(linesFrom(memo.lines));
        } else {
          if (!Number.isFinite(queryInvoiceId) || queryInvoiceId <= 0) {
            throw new Error("Open a paid invoice and create the note from there.");
          }
          const filled = await prefillMemo(queryInvoiceId, queryType);
          if (cancelled) return;
          setPrefill(filled);
          setTaxInvoiceId(filled.taxInvoiceId);
          setMemoType(filled.memoType);
          setVatEnabled(Boolean(filled.vatEnabled));
          setVatPercent(String(filled.vatPercent ?? 0));
          setLines(linesFrom(filled.lines));
        }
      } catch (e: unknown) {
        if (!cancelled) {
          showToast.error({
            title: "Could not open memo",
            description: axiosErrorMessage(e, e instanceof Error ? e.message : "Request failed"),
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [draftId, editing, navigate, queryInvoiceId, queryType]);

  const totals = useMemo(() => {
    const subtotal = lines.reduce((sum, line) => {
      const qty = Number(line.quantity) || 0;
      const price = Number(line.unitPrice) || 0;
      return sum + qty * price;
    }, 0);
    const percent = vatEnabled ? Number(vatPercent) || 0 : 0;
    const vat = subtotal * (percent / 100);
    const grand = subtotal + vat;
    const original = moneyNumber(prefill?.originalGrandTotal);
    const correct = memoType === "CREDIT" ? original - grand : original + grand;
    return { subtotal, vat, grand, correct };
  }, [lines, memoType, prefill?.originalGrandTotal, vatEnabled, vatPercent]);

  function payload(): MemoSaveBody {
    if (taxInvoiceId == null) {
      throw new Error("Invoice is missing.");
    }
    return {
      draftId: editing ? draftId : undefined,
      taxInvoiceId,
      memoType,
      memoDate,
      settlementMode: memoType === "CREDIT" ? settlementMode : null,
      reasonText,
      vatEnabled,
      vatPercent: Number(vatPercent) || 0,
      lines: lines.map((line, index) => ({
        lineNo: index + 1,
        description: line.description,
        referenceInvoiceLineId: line.referenceInvoiceLineId,
        quantity: Number(line.quantity) || 0,
        unit: line.unit,
        unitPrice: Number(line.unitPrice) || 0,
      })),
    };
  }

  async function submit(issue: boolean) {
    setSaving(true);
    try {
      const saved = issue ? await issueMemo(payload()) : await saveMemoDraft(payload());
      showToast.success({
        title: issue ? "Memo issued" : "Draft saved",
        description: saved.memoNumber ?? `Memo #${saved.id}`,
      });
      navigate(`/billing/memos/${saved.id}`);
    } catch (e: unknown) {
      showToast.error({
        title: issue ? "Could not issue" : "Could not save draft",
        description: axiosErrorMessage(e, "Request failed"),
      });
    } finally {
      setSaving(false);
    }
  }

  const title = memoType === "CREDIT" ? "Credit note" : "Debit note";

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Billing & Payment", to: "/billing" },
          { label: "Credit / debit notes", to: "/billing/memos" },
          { label: title },
        ]}
        title={title}
        description={
          prefill
            ? `Against invoice ${prefill.taxInvoiceNumber || prefill.taxInvoiceId}. Original ${formatThb(prefill.originalGrandTotal)} THB. Still creditable ${formatThb(prefill.remainingCreditable)} THB.`
            : "Adjust a paid invoice that already has a receipt."
        }
      />
      {loading ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
      {!loading && prefill ? (
        <div className="space-y-4 max-w-4xl">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="memo-date">Memo date</Label>
              <Input id="memo-date" type="date" value={memoDate} onChange={(e) => setMemoDate(e.target.value)} />
            </div>
            {memoType === "CREDIT" ? (
              <div className="space-y-1.5">
                <Label htmlFor="settlement">Settlement</Label>
                <select
                  id="settlement"
                  className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                  value={settlementMode}
                  onChange={(e) => setSettlementMode(e.target.value as MemoSettlementMode)}
                >
                  <option value="CARRY_FORWARD">Carry forward to a later invoice</option>
                  <option value="REFUND">Refund the customer</option>
                </select>
              </div>
            ) : (
              <p className="self-end text-sm text-muted-foreground">
                This debit note is collected on its own. The original invoice stays paid.
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reason">Reason</Label>
            <Textarea id="reason" value={reasonText} onChange={(e) => setReasonText(e.target.value)} rows={3} />
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={vatEnabled} onChange={(e) => setVatEnabled(e.target.checked)} />
              VAT
            </label>
            <div className="space-y-1.5">
              <Label htmlFor="vat">VAT %</Label>
              <Input
                id="vat"
                className="w-28"
                value={vatPercent}
                disabled={!vatEnabled}
                onChange={(e) => setVatPercent(e.target.value)}
              />
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left">
                <tr>
                  <th className="px-2 py-2">Description</th>
                  <th className="px-2 py-2">Qty</th>
                  <th className="px-2 py-2">Unit</th>
                  <th className="px-2 py-2">Price</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => (
                  <tr key={line.key} className="border-t">
                    <td className="px-2 py-2">
                      <Input
                        value={line.description}
                        onChange={(e) =>
                          setLines((rows) =>
                            rows.map((row) => (row.key === line.key ? { ...row, description: e.target.value } : row)),
                          )
                        }
                      />
                    </td>
                    <td className="px-2 py-2">
                      <Input
                        className="w-24"
                        value={line.quantity}
                        onChange={(e) =>
                          setLines((rows) =>
                            rows.map((row) => (row.key === line.key ? { ...row, quantity: e.target.value } : row)),
                          )
                        }
                      />
                    </td>
                    <td className="px-2 py-2">
                      <Input
                        className="w-24"
                        value={line.unit}
                        onChange={(e) =>
                          setLines((rows) =>
                            rows.map((row) => (row.key === line.key ? { ...row, unit: e.target.value } : row)),
                          )
                        }
                      />
                    </td>
                    <td className="px-2 py-2">
                      <Input
                        className="w-32"
                        value={line.unitPrice}
                        onChange={(e) =>
                          setLines((rows) =>
                            rows.map((row) => (row.key === line.key ? { ...row, unitPrice: e.target.value } : row)),
                          )
                        }
                      />
                    </td>
                    <td className="px-2 py-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setLines((rows) => rows.filter((row) => row.key !== line.key))}
                      >
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setLines((rows) => [
                ...rows,
                {
                  key: `new-${Date.now()}`,
                  lineNo: rows.length + 1,
                  description: "",
                  referenceInvoiceLineId: null,
                  quantity: "1",
                  unit: "job",
                  unitPrice: "0",
                },
              ])
            }
          >
            Add line
          </Button>
          <dl className="grid max-w-sm gap-1 text-sm">
            <div className="flex justify-between"><dt>Difference before VAT</dt><dd className="font-mono">{formatThb(totals.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>VAT</dt><dd className="font-mono">{formatThb(totals.vat)}</dd></div>
            <div className="flex justify-between font-medium"><dt>{title} total</dt><dd className="font-mono">{formatThb(totals.grand)}</dd></div>
            <div className="flex justify-between"><dt>Correct amount</dt><dd className="font-mono">{formatThb(totals.correct)}</dd></div>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={() => void submit(false)}>
              Save draft
            </Button>
            <Button type="button" disabled={saving} onClick={() => void submit(true)}>
              Issue
            </Button>
            <Button type="button" variant="ghost" asChild>
              <Link to={taxInvoiceId != null ? `/billing/tax-invoice/${taxInvoiceId}` : "/billing"}>Cancel</Link>
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
