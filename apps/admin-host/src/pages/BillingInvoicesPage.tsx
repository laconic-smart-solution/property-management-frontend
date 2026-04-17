import { useEffect, useMemo, useState } from "react";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { Button, Skeleton } from "@repo/ui";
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

export function BillingInvoicesPage() {
  const [rows, setRows] = useState<AdminInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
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
        if (!mounted) return;
        setRows(Array.isArray(payload.data) ? payload.data : []);
        setTotalPages(Math.max(1, Number(payload.meta?.totalPages ?? 1)));
      } catch (e: unknown) {
        if (!mounted) return;
        setError(e instanceof Error ? e.message : "Failed to load invoices");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void run();
    return () => {
      mounted = false;
    };
  }, [page, pageSize]);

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
              <th className="px-3 py-2">PDF</th>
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
                <td className="px-3 py-2">{row.status || "-"}</td>
                <td className="px-3 py-2">
                  {row.invoicePdfUrl ? (
                    <a
                      href={row.invoicePdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline"
                    >
                      Open
                    </a>
                  ) : (
                    "-"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }, [error, loading, rows]);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Billing & Payment" }]}
        title="Invoices"
        description="Track booking invoices and payment status."
      />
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
    </div>
  );
}
