import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import {
  getReceiptById,
  type ReceiptDetail,
  mapReceiptDetailToTaxInvoiceDetail,
  downloadReceiptPdf,
} from "@/shared/api/lily-receipt-api";
import { mapTaxInvoiceDetailToFormValues } from "@/pages/billing/tax-invoice-detail-mapper";
import {
  formatTaxInvoiceEntitySummary,
  isTaxInvoiceEntityType,
  TAX_INVOICE_ENTITY_TYPE_LABEL,
} from "@/pages/billing/tax-invoice-entity";
import { InvoicePreview, printInvoiceDocument } from "@/features/billing/component/Invoice";
import { PageHeader } from "@/components/shell/PageHeader";
import {
  RECEIPT_VARIANTS,
  type ReceiptVariantId,
} from "@/pages/billing/receipt-variant";
import type { TaxInvoiceFormValues } from "@/pages/billing/tax-invoice-form.schema";
import { Button, cn, Skeleton } from "@repo/ui";
import { Pencil, Printer } from "lucide-react";

function formatIsoInstant(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = String(d.getFullYear());
  const time = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  return `${dd}/${mm}/${yyyy}, ${time}`;
}

function MetaBlock({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <div className="text-xs font-medium text-stone-500">{label}</div>
      <div
        className={cn(
          "mt-0.5 text-sm text-stone-900",
          mono && "font-mono text-xs wrap-break-words",
        )}
      >
        {value}
      </div>
    </div>
  );
}

export function BillingGeneratedReceiptDetailPage({
  variant: variantId = "tax",
}: {
  variant?: ReceiptVariantId;
}) {
  const variant = RECEIPT_VARIANTS[variantId];
  const { receiptId: receiptIdParam } = useParams<{ receiptId: string }>();
  const [searchParams] = useSearchParams();
  const rawId = receiptIdParam || searchParams.get("id") || "";
  const receiptId = Number(rawId);

  const [detail, setDetail] = useState<ReceiptDetail | null>(null);
  const [previewValues, setPreviewValues] =
    useState<TaxInvoiceFormValues | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const validId = useMemo(
    () => Number.isFinite(receiptId) && receiptId > 0,
    [receiptId],
  );

  const load = useCallback(async () => {
    if (!Number.isFinite(receiptId) || receiptId <= 0) return;
    const r = await getReceiptById(receiptId, variant.apiPath);
    setDetail(r);
    const mapped = mapTaxInvoiceDetailToFormValues(
      mapReceiptDetailToTaxInvoiceDetail(r),
    );
    /** Received-by on the document comes from API `approveBy*` / `approvedDate`, not signature dates. */
    setPreviewValues({
      ...mapped,
      signatures: { ...mapped.signatures, receivedByDate: "" },
    });
  }, [receiptId, variant]);

  useEffect(() => {
    if (!validId) {
      setLoading(false);
      setError("Invalid receipt id.");
      return;
    }
    let mounted = true;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        await load();
        if (!mounted) return;
      } catch (e: unknown) {
        if (!mounted) return;
        setError(axiosErrorMessage(e, "Failed to load receipt"));
        setDetail(null);
        setPreviewValues(null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [load, validId]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-2/3 max-w-md" />
        <div className="grid gap-6 lg:grid-cols-[minmax(280px,380px)_1fr]">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="min-h-[480px] rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !detail || !previewValues) {
    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[{ label: "Billing & Payment" }, { label: "Receipt" }]}
          title="Could not load receipt"
        />
        <p className="text-sm text-destructive">{error ?? "Unknown error."}</p>
      </div>
    );
  }

  const invoiceId = detail.invoiceId ?? null;
  const titleNo =
    detail.document?.taxInvoiceNumber?.trim() || `Receipt #${receiptId}`;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Billing & Payment" }, { label: titleNo }]}
        title="Generated receipt"
        description="Received-by on the document uses Lily receipt fields (approveByUserId, approveByUserName, approveByUserEmail, approvedDate), not the invoice signature line."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="gap-2 shrink-0"
              onClick={() => {
                const title =
                  detail.document?.taxInvoiceNumber?.trim() ||
                  `Receipt #${receiptId}`;
                printInvoiceDocument("receipt-detail-preview", title);
              }}
            >
              <Printer className="size-4" />
              Print
            </Button>
            <Button asChild variant="default" className="shrink-0 gap-2">
              <Link to={`${variant.editorPath}?receiptId=${receiptId}`}>
                <Pencil className="size-4" />
                Edit receipt
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(280px,380px)_1fr]">
        <aside className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="space-y-3 border-t border-stone-100 pt-1">
            <MetaBlock label="Receipt id" value={String(receiptId)} mono />
            {invoiceId != null && invoiceId > 0 ? (
              <div>
                <div className="text-xs font-medium text-stone-500">
                  Tax invoice
                </div>
                <Link
                  to={`/billing/tax-invoice/${invoiceId}`}
                  className="mt-0.5 inline-block text-sm text-primary underline-offset-4 hover:underline"
                >
                  Open invoice #{invoiceId}
                </Link>
              </div>
            ) : null}
            <MetaBlock
              label="Received by"
              value={
                detail.approveByUserName?.trim() ||
                detail.approveByUserEmail?.trim() ||
                (detail.approveByUserId != null
                  ? `User #${detail.approveByUserId}`
                  : "—")
              }
            />
            <MetaBlock
              label="Received at"
              value={formatIsoInstant(detail.approvedDate ?? undefined)}
            />
            <MetaBlock
              label="Source"
              value={
                detail.entityType != null &&
                isTaxInvoiceEntityType(detail.entityType)
                  ? `${TAX_INVOICE_ENTITY_TYPE_LABEL[detail.entityType]} · id ${detail.entityId ?? "—"}`
                  : "—"
              }
            />
            <MetaBlock
              label="Linked entity"
              value={formatTaxInvoiceEntitySummary(
                detail.entityType,
                detail.entityId ?? null,
                {
                  bookingId: detail.bookingId,
                  linkedBookingReference:
                    detail.document?.linkedBookingReference,
                },
              )}
            />
          </div>
        </aside>
        <div className="min-w-0 overflow-x-auto rounded-xl border border-stone-200 bg-stone-100/80 p-4 shadow-inner">
          <InvoicePreview
            id="receipt-detail-preview"
            data={previewValues}
            plainReceipt={variant.id === "customer"}
            receivedByFromApi={{
              userId: detail.approveByUserId,
              userName: detail.approveByUserName,
              userEmail: detail.approveByUserEmail,
              atIso: detail.approvedDate,
            }}
          />
        </div>
      </div>
    </div>
  );
}
