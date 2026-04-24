import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Skeleton,
  showToast,
} from "@repo/ui";
import { FileText, MoreVertical, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";

type AdminInvoice = {
  id: number;
  createdAt?: string;
  invoiceNumber?: string;
  bookingId?: number;
  bookingReference?: string;
  authServerUserId?: string;
  amount?: number;
  currencyCode?: string;
  status?: "PENDING" | "PAID" | "CANCELLED";
  invoicePdfUrl?: string;
};

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: {
    pageNumber?: number;
    pageSize?: number;
    totalElements?: number;
    totalPages?: number;
  };
};

const STATUS_OPTIONS = ["PENDING", "PAID", "CANCELLED"] as const;

function statusBadgeClass(status: AdminInvoice["status"]) {
  if (status === "PAID") {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
  }
  if (status === "CANCELLED") {
    return "bg-rose-50 text-rose-700 ring-1 ring-rose-200";
  }
  return "bg-amber-50 text-amber-700 ring-1 ring-amber-200";
}

export function BillingInvoicesPage() {
  const [rows, setRows] = useState<AdminInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [draftStatusById, setDraftStatusById] = useState<Record<number, AdminInvoice["status"]>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [statusModalInvoice, setStatusModalInvoice] = useState<AdminInvoice | null>(null);
  const [statusModalValue, setStatusModalValue] = useState<AdminInvoice["status"]>("PENDING");

  const loadInvoices = async (opts: { silent?: boolean } = {}) => {
    const { silent = false } = opts;
    if (!silent) {
      setLoading(true);
    }
    setError(null);
    const token = getAccessToken();
    const res = await fetch(`${appEnv.baseURL}/api/invoices/v1/invoices/pageable`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        pageNumber: page,
        pageSize,
        sortBy: "createdAt",
        sortOrder: "DESC",
        filter: {},
      }),
    });
    if (!res.ok) {
      throw new Error(`Request failed (${res.status})`);
    }
    const payload = (await res.json()) as ApiEnvelope<AdminInvoice[]>;
    const nextRows = Array.isArray(payload.data) ? payload.data : [];
    setRows(nextRows);
    setTotalPages(Math.max(1, Number(payload.meta?.totalPages ?? 1)));
    setDraftStatusById((prev) => {
      const next: Record<number, AdminInvoice["status"]> = {};
      for (const row of nextRows) {
        next[row.id] = prev[row.id] ?? row.status ?? "PENDING";
      }
      return next;
    });
    if (!silent) {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        await loadInvoices();
      } catch (e: unknown) {
        if (!mounted) return;
        setError(e instanceof Error ? e.message : "Failed to load invoices");
        setLoading(false);
      }
    };
    void run();
    return () => {
      mounted = false;
    };
  }, [page, pageSize]);

  async function saveStatus(row: AdminInvoice, nextStatus: AdminInvoice["status"] | undefined) {
    if (!nextStatus || nextStatus === row.status) {
      return;
    }
    setSavingId(row.id);
    try {
      const token = getAccessToken();
      const res = await fetch(`${appEnv.baseURL}/api/invoices/v1/invoices/${row.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        throw new Error(`Request failed (${res.status})`);
      }
      await loadInvoices({ silent: true });
      setDraftStatusById((prev) => ({
        ...prev,
        [row.id]: nextStatus,
      }));
      showToast.success({
        title: "Invoice status updated",
        description: `${row.invoiceNumber ?? `Invoice #${row.id}`} -> ${nextStatus}`,
      });
    } catch (e: unknown) {
      showToast.error({
        title: "Could not update invoice status",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setSavingId(null);
    }
  }

  async function submitStatusFromModal() {
    if (!statusModalInvoice) {
      return;
    }
    await saveStatus(statusModalInvoice, statusModalValue);
    setStatusModalInvoice(null);
  }

  function openStatusModal(row: AdminInvoice) {
    setStatusModalInvoice(row);
    setStatusModalValue(draftStatusById[row.id] ?? row.status ?? "PENDING");
  }

  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  const content = useMemo(() => {
    if (loading) {
      return (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      );
    }
    if (error) {
      return <p className="text-sm text-destructive">{error}</p>;
    }
    if (rows.length === 0) {
      return <p className="text-sm text-muted-foreground">No invoices found.</p>;
    }
    return (
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="px-3 py-2">Invoice</th>
              <th className="px-3 py-2">Booking</th>
              <th className="px-3 py-2">Customer</th>
              <th className="px-3 py-2">Amount</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b">
                <td className="px-3 py-2 font-medium">{row.invoiceNumber || "-"}</td>
                <td className="px-3 py-2">{row.bookingReference || row.bookingId || "-"}</td>
                <td className="px-3 py-2">{row.authServerUserId || "-"}</td>
                <td className="px-3 py-2">
                  {(row.currencyCode || "THB") + " " + String(row.amount ?? 0)}
                </td>
                <td className="px-3 py-2">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${statusBadgeClass(row.status)}`}>
                    {row.status || "-"}
                  </span>
                </td>
                <td className="px-3 py-2 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0"
                        disabled={savingId === row.id}
                        aria-label="Invoice actions"
                      >
                        <MoreVertical className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="min-w-[180px]">
                      <DropdownMenuItem onSelect={() => openStatusModal(row)}>
                        <RefreshCw className="size-4" />
                        Change status
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={!row.invoicePdfUrl}
                        onSelect={() => {
                          if (!row.invoicePdfUrl) return;
                          window.open(row.invoicePdfUrl, "_blank", "noopener,noreferrer");
                        }}
                      >
                        <FileText className="size-4" />
                        Open PDF
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }, [error, loading, rows, savingId, draftStatusById]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          breadcrumbs={[{ label: "Billing & Payment" }]}
          title="Invoices"
          description="Track booking invoices and payment status."
        />
        <Button asChild className="shrink-0">
          <Link to="/billing/tax-invoice/new">Create tax invoice</Link>
        </Button>
      </div>
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        {content}
        <div className="mt-4 flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" disabled={!hasPrev} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-xs text-muted-foreground">
            Page {page} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={!hasNext} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      </div>
      <Dialog open={statusModalInvoice != null} onOpenChange={(open) => !open && setStatusModalInvoice(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change invoice status</DialogTitle>
            <DialogDescription>
              {statusModalInvoice?.invoiceNumber ?? `Invoice #${statusModalInvoice?.id ?? ""}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <label className="text-sm font-medium text-stone-700">New status</label>
            <select
              className="h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-sm"
              value={statusModalValue}
              onChange={(e) => setStatusModalValue(e.target.value as AdminInvoice["status"])}
              disabled={statusModalInvoice == null || (savingId != null && savingId === statusModalInvoice.id)}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusModalInvoice(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => void submitStatusFromModal()}
              disabled={
                statusModalInvoice == null ||
                statusModalValue === (statusModalInvoice.status ?? "PENDING") ||
                (savingId != null && savingId === statusModalInvoice.id)
              }
            >
              {statusModalInvoice && savingId === statusModalInvoice.id ? "Saving..." : "Save status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
