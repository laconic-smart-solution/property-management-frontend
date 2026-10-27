import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Input, showToast } from "@repo/ui";
import { PageHeader } from "@/components/shell/PageHeader";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import {
  formatThb,
  pageMemos,
  type MemoListItem,
  type MemoStatus,
  type MemoType,
} from "@/shared/api/lily-memo-api";

export function MemoListPage() {
  const [rows, setRows] = useState<MemoListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [memoType, setMemoType] = useState<"" | MemoType>("");
  const [status, setStatus] = useState<"" | MemoStatus>("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void pageMemos({
      pageNumber: 1,
      pageSize: 50,
      sortBy: "memoDate",
      sortOrder: "DESC",
      filter: {
        search: search.trim() || undefined,
        memoType: memoType || undefined,
        status: status || undefined,
      },
    })
      .then((result) => {
        if (!cancelled) {
          setRows(result.rows);
          setTotal(result.total);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          showToast.error({
            title: "Could not load memos",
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
  }, [search, memoType, status]);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Billing & Payment", to: "/billing" }, { label: "Credit / debit notes" }]}
        title="Credit / debit notes"
        description="Issued against a paid invoice that already has a receipt. Open the invoice to create one."
      />
      <div className="flex flex-wrap gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Number, customer, or invoice"
          className="max-w-xs"
        />
        <select
          className="h-9 rounded-md border bg-background px-2 text-sm"
          value={memoType}
          onChange={(e) => setMemoType(e.target.value as "" | MemoType)}
        >
          <option value="">All types</option>
          <option value="CREDIT">Credit note</option>
          <option value="DEBIT">Debit note</option>
        </select>
        <select
          className="h-9 rounded-md border bg-background px-2 text-sm"
          value={status}
          onChange={(e) => setStatus(e.target.value as "" | MemoStatus)}
        >
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="ISSUED">Issued</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>
      <p className="text-sm text-muted-foreground">{loading ? "Loading…" : `${total} notes`}</p>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left">
            <tr>
              <th className="px-3 py-2">Number</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Invoice</th>
              <th className="px-3 py-2">Customer</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t">
                <td className="px-3 py-2">
                  <Link className="font-medium underline-offset-2 hover:underline" to={`/billing/memos/${row.id}`}>
                    {row.memoNumber || `Draft #${row.id}`}
                  </Link>
                </td>
                <td className="px-3 py-2">{row.memoType === "CREDIT" ? "Credit" : "Debit"}</td>
                <td className="px-3 py-2">{row.memoDate ?? "—"}</td>
                <td className="px-3 py-2">
                  {row.taxInvoiceId != null ? (
                    <Link className="hover:underline" to={`/billing/tax-invoice/${row.taxInvoiceId}`}>
                      {row.taxInvoiceNumber || `#${row.taxInvoiceId}`}
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-3 py-2">{row.customerName || "—"}</td>
                <td className="px-3 py-2">{row.status}</td>
                <td className="px-3 py-2 text-right font-mono">{formatThb(row.grandTotal)}</td>
              </tr>
            ))}
            {!loading && rows.length === 0 ? (
              <tr>
                <td className="px-3 py-6 text-muted-foreground" colSpan={7}>
                  No credit or debit notes yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <Button asChild variant="outline" size="sm">
        <Link to="/billing">Back to invoices</Link>
      </Button>
    </div>
  );
}
