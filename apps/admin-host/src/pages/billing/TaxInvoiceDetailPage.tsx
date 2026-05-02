import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import {
  type TaxInvoiceDetail,
  type TaxInvoiceImageNote,
  type TaxInvoiceStatusValue,
  TAX_INVOICE_STATUS_DESCRIPTIONS,
  TAX_INVOICE_STATUS_OPTIONS,
  getTaxInvoiceById,
  getTaxInvoiceImageNotes,
  patchTaxInvoiceStatus,
  postTaxInvoiceImageNote,
} from "@/shared/api/lily-tax-invoice-api";
import { uploadLilyImageFile } from "@/shared/api/lily-image-client";
import { PaymentProofImage } from "@/pages/billing/PaymentProofImage";
import { mapTaxInvoiceDetailToFormValues } from "@/pages/billing/tax-invoice-detail-mapper";
import {
  formatTaxInvoiceEntitySummary,
  isTaxInvoiceEditableStatus,
  isTaxInvoiceEntityType,
  TAX_INVOICE_ENTITY_TYPE_LABEL,
} from "@/pages/billing/tax-invoice-entity";
import {
  isReceiptDocumentTitle,
  taxInvoiceDraftEditorPath,
} from "@/pages/billing/tax-invoice-document-kind";
import { InvoicePreview } from "@/features/billing/component/Invoice";
import { PageHeader } from "@/components/shell/PageHeader";
import type { TaxInvoiceFormValues } from "@/pages/billing/tax-invoice-form.schema";
import {
  Button,
  cn,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
  FormImageInput,
  FormTextarea,
  Label,
  RadioGroup,
  RadioGroupItem,
  showToast,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useForm,
} from "@repo/ui";
import { ArrowLeft, Loader2, Pencil } from "lucide-react";

function statusBadgeClass(status: string | null | undefined) {
  const s = status ?? "";
  if (s === "PAID" || s === "ISSUED") {
    return "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200";
  }
  if (s === "CANCELLED" || s === "FAILED" || s === "REFUNDED") {
    return "bg-rose-50 text-rose-800 ring-1 ring-rose-200";
  }
  if (s === "DRAFT" || s === "PENDING") {
    return "bg-slate-50 text-slate-800 ring-1 ring-slate-200";
  }
  if (s === "OVERDUE") {
    return "bg-orange-50 text-orange-900 ring-1 ring-orange-200";
  }
  return "bg-amber-50 text-amber-800 ring-1 ring-amber-200";
}

function formatIsoInstant(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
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

const manualPaymentFormSchema = z
  .object({
    file: z.instanceof(File).nullable(),
    note: z.string().optional(),
  })
  .refine((d) => d.file != null || Boolean(d.note?.trim()), {
    message: "Add an image or a note (or both).",
    path: ["file"],
  });

type ManualPaymentFormValues = z.infer<typeof manualPaymentFormSchema>;

function canRecordManualPayment(status: string | null | undefined): boolean {
  const s = status ?? "";
  return s === "ISSUED" || s === "OVERDUE" || s === "PENDING";
}

function ManualPaymentProofList({ rows }: { rows: TaxInvoiceImageNote[] }) {
  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-stone-200 bg-stone-50/50 px-3 py-4 text-center text-sm text-stone-500">
        No payment proof recorded yet. Use the &quot;Record payment&quot; tab to
        add a transfer slip or note.
      </p>
    );
  }
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li
          key={row.id}
          className="overflow-hidden rounded-lg border border-stone-200 bg-stone-50/80"
        >
          {row.imageUrl?.trim() ? (
            <PaymentProofImage
              imageUrl={row.imageUrl}
              className="block border-b border-stone-200 bg-white"
            />
          ) : null}
          {row.note?.trim() ? (
            <p className="p-2 text-xs text-stone-800 whitespace-pre-wrap">
              {row.note}
            </p>
          ) : null}
          {row.createdAt ? (
            <p className="px-2 pb-2 text-[10px] text-stone-500">
              {formatIsoInstant(row.createdAt)}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function TaxInvoiceManualPaymentForm({
  taxInvoiceId,
  onDone,
}: {
  taxInvoiceId: number;
  onDone: () => Promise<void>;
}) {
  const form = useForm<ManualPaymentFormValues>({
    resolver: zodResolver(manualPaymentFormSchema),
    defaultValues: { file: null, note: "" },
  });
  const [pending, setPending] = useState(false);

  return (
    <Form {...form}>
      <form
        className="space-y-3"
        onSubmit={form.handleSubmit(async (data) => {
          setPending(true);
          try {
            let imageUrl: string | undefined;
            if (data.file) {
              imageUrl = await uploadLilyImageFile(
                data.file,
                "tax-invoice-payments",
              );
            }
            const note = data.note?.trim() || undefined;
            await postTaxInvoiceImageNote(taxInvoiceId, { imageUrl, note });
            await patchTaxInvoiceStatus(taxInvoiceId, "PENDING");
            showToast.success({
              title: "Manual payment recorded",
              description: "Invoice status is now PENDING for review.",
            });
            form.reset({ file: null, note: "" });
            await onDone();
          } catch (e: unknown) {
            showToast.error({
              title: "Could not save",
              description: axiosErrorMessage(e, "Request failed"),
            });
          } finally {
            setPending(false);
          }
        })}
      >
        <FormImageInput
          form={form}
          name="file"
          label="Transfer slip (image)"
          disabled={pending}
        />
        <FormTextarea
          form={form}
          name="note"
          label="Note (optional if an image is added)"
          disabled={pending}
        />
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Saving…
            </>
          ) : (
            "Record manual payment"
          )}
        </Button>
      </form>
    </Form>
  );
}

export function TaxInvoiceDetailPage() {
  const { invoiceId: invoiceIdParam } = useParams<{ invoiceId: string }>();
  const invoiceId = Number(invoiceIdParam);

  const [detail, setDetail] = useState<TaxInvoiceDetail | null>(null);
  const [previewValues, setPreviewValues] =
    useState<TaxInvoiceFormValues | null>(null);
  const [imageNotes, setImageNotes] = useState<TaxInvoiceImageNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [statusDraft, setStatusDraft] = useState<TaxInvoiceStatusValue>("DRAFT");
  const [statusSaving, setStatusSaving] = useState(false);

  const validId = useMemo(
    () => Number.isFinite(invoiceId) && invoiceId > 0,
    [invoiceId],
  );

  const refreshAfterManual = useCallback(async () => {
    if (!Number.isFinite(invoiceId) || invoiceId <= 0) return;
    const d = await getTaxInvoiceById(invoiceId);
    setDetail(d);
    setPreviewValues(mapTaxInvoiceDetailToFormValues(d));
    try {
      setImageNotes(await getTaxInvoiceImageNotes(invoiceId));
    } catch {
      setImageNotes([]);
    }
  }, [invoiceId]);

  useEffect(() => {
    if (!validId) {
      setLoading(false);
      setError(null);
      setDetail(null);
      setPreviewValues(null);
      setImageNotes([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const d = await getTaxInvoiceById(invoiceId);
        if (cancelled) return;
        setDetail(d);
        setPreviewValues(mapTaxInvoiceDetailToFormValues(d));
        let notes: TaxInvoiceImageNote[] = [];
        try {
          notes = await getTaxInvoiceImageNotes(invoiceId);
        } catch {
          notes = [];
        }
        if (!cancelled) {
          setImageNotes(notes);
        }
      } catch (e: unknown) {
        if (!cancelled) {
          setError(axiosErrorMessage(e, "Failed to load tax invoice"));
          setDetail(null);
          setPreviewValues(null);
          setImageNotes([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [validId, invoiceId]);

  if (!validId) {
    return (
      <div className="space-y-4">
        <PageHeader
          breadcrumbs={[
            { label: "Billing & Payment" },
            { label: "Invalid invoice" },
          ]}
          title="Invalid link"
        />
        <Button asChild variant="outline" size="sm">
          <Link to="/billing">
            <ArrowLeft className="size-4" />
            Back to tax invoices
          </Link>
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-2/3 max-w-md" />
        <div className="grid gap-6 lg:grid-cols-[minmax(280px,380px)_1fr]">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="min-h-[480px] rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !detail || !previewValues) {
    return (
      <div className="space-y-4">
        <PageHeader
          breadcrumbs={[
            { label: "Billing & Payment" },
            { label: "Tax invoice" },
          ]}
          title="Could not load invoice"
        />
        <p className="text-sm text-destructive">{error ?? "Unknown error."}</p>
        <Button asChild variant="outline" size="sm">
          <Link to="/billing">
            <ArrowLeft className="size-4" />
            Back to tax invoices
          </Link>
        </Button>
      </div>
    );
  }

  const titleNo =
    detail.document?.taxInvoiceNumber?.trim() || `Tax invoice #${detail.id}`;
  const detailIsReceipt = isReceiptDocumentTitle(
    detail.document?.documentTitleEn,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          breadcrumbs={[{ label: "Billing & Payment" }, { label: titleNo }]}
          title={detailIsReceipt ? "Invoice & receipt" : "Tax invoice"}
          description="Read-only view — same layout as the issued document preview in the wizard."
        />
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {isTaxInvoiceEditableStatus(detail.status) ? (
            <Button asChild variant="default" className="shrink-0">
              <Link
                to={taxInvoiceDraftEditorPath({
                  id: detail.id,
                  documentTitleEn: detail.document?.documentTitleEn,
                })}
              >
                <Pencil className="size-4" />
                Edit
              </Link>
            </Button>
          ) : null}
          {isTaxInvoiceEditableStatus(detail.status) ? (
            <Button
              type="button"
              variant="outline"
              className="shrink-0"
              onClick={() => {
                const cur = (detail.status ?? "DRAFT").trim().toUpperCase();
                const safe = TAX_INVOICE_STATUS_OPTIONS.includes(cur as TaxInvoiceStatusValue)
                  ? (cur as TaxInvoiceStatusValue)
                  : "DRAFT";
                setStatusDraft(safe);
                setStatusDialogOpen(true);
              }}
            >
              Change status
            </Button>
          ) : null}
          <Button asChild variant="outline" className="shrink-0">
            <Link to="/billing">
              <ArrowLeft className="size-4" />
              Back to list
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(280px,380px)_1fr]">
        <aside className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                statusBadgeClass(detail.status),
              )}
            >
              {detail.status ?? "—"}
            </span>
            <span className="text-xs text-stone-500">id #{detail.id}</span>
          </div>
          <div className="space-y-3 border-t border-stone-100 pt-3">
            <MetaBlock
              label="Document date"
              value={detail.document?.documentDate?.trim() || "—"}
            />
            <MetaBlock
              label="Customer"
              value={detail.customer?.name?.trim() || "—"}
            />
            <MetaBlock
              label="Grand total (THB)"
              value={String(detail.grandTotal ?? "—")}
              mono
            />
            <MetaBlock
              label="Paid at"
              value={formatIsoInstant(detail.paidAt ?? undefined)}
            />
            <MetaBlock
              label="Source"
              value={
                detail.entityType != null &&
                isTaxInvoiceEntityType(detail.entityType)
                  ? `${TAX_INVOICE_ENTITY_TYPE_LABEL[detail.entityType]} · id ${detail.entityId ?? "—"}`
                  : formatTaxInvoiceEntitySummary(
                      detail.entityType,
                      detail.entityId ?? null,
                      {
                        bookingId: detail.bookingId,
                        linkedBookingReference:
                          detail.document?.linkedBookingReference,
                      },
                    )
              }
            />
            {detail.entityType === "SERVICE_OFFER" &&
            detail.entityId != null &&
            detail.entityId > 0 ? (
              <Link
                to={`/service-offer/${detail.entityId}`}
                className="inline-block text-sm font-medium text-primary hover:underline"
              >
                Open service offer
              </Link>
            ) : null}
            {detail.paymentProvider ? (
              <MetaBlock
                label="Payment provider"
                value={detail.paymentProvider}
              />
            ) : null}
            {detail.organizationId != null ? (
              <MetaBlock
                label="Organization id"
                value={String(detail.organizationId)}
                mono
              />
            ) : null}
          </div>
          {canRecordManualPayment(detail.status) ? (
            <div className="border-t border-stone-100 pt-3">
              <Tabs defaultValue="record" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="record" className="text-xs sm:text-sm">
                    Record payment
                  </TabsTrigger>
                  <TabsTrigger value="proof" className="text-xs sm:text-sm">
                    Payment proof
                    {imageNotes.length > 0 ? (
                      <span className="ml-1.5 rounded-full bg-stone-200 px-1.5 py-0.5 text-[10px] font-semibold text-stone-700">
                        {imageNotes.length}
                      </span>
                    ) : null}
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="record" className="mt-3 space-y-2">
                  <p className="text-xs text-stone-500">
                    Upload a transfer slip (drag-and-drop or click) and/or a
                    note. Status becomes PENDING for review.
                  </p>
                  <TaxInvoiceManualPaymentForm
                    taxInvoiceId={detail.id}
                    onDone={refreshAfterManual}
                  />
                </TabsContent>
                <TabsContent value="proof" className="mt-3">
                  <ManualPaymentProofList rows={imageNotes} />
                </TabsContent>
              </Tabs>
            </div>
          ) : imageNotes.length > 0 ? (
            <div className="space-y-2 border-t border-stone-100 pt-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                Manual payment proof
              </div>
              <ManualPaymentProofList rows={imageNotes} />
            </div>
          ) : null}
        </aside>

        <div className="min-w-0 overflow-auto rounded-xl border border-stone-200 bg-stone-50/80 p-3 shadow-inner sm:p-4">
          <div className="mx-auto w-full max-w-[880px] overflow-auto">
            <InvoicePreview
              data={previewValues}
              minLineRows={2}
              className="shadow-lg"
            />
          </div>
        </div>
      </div>

      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change tax invoice status</DialogTitle>
            <DialogDescription>
              {detail.document?.taxInvoiceNumber?.trim() || `Invoice #${detail.id}`}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[50vh] space-y-3 overflow-y-auto">
            <p className="text-sm font-medium text-stone-700">New status</p>
            <RadioGroup
              value={statusDraft}
              onValueChange={(v) => setStatusDraft(v as TaxInvoiceStatusValue)}
              disabled={statusSaving}
              className="grid gap-2"
            >
              {TAX_INVOICE_STATUS_OPTIONS.map((s) => {
                const sid = `tax-inv-detail-status-${s}`;
                const selected = statusDraft === s;
                return (
                  <div
                    key={s}
                    className={cn(
                      "flex gap-3 rounded-lg border bg-white p-3 transition-colors",
                      selected
                        ? "border-stone-400 bg-stone-50 ring-1 ring-stone-300/80"
                        : "border-stone-200 hover:border-stone-300",
                    )}
                  >
                    <RadioGroupItem value={s} id={sid} className="mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <Label
                        htmlFor={sid}
                        className="cursor-pointer text-sm font-semibold text-stone-900"
                      >
                        {s}
                      </Label>
                      <p className="mt-0.5 text-xs leading-snug text-stone-600">
                        {TAX_INVOICE_STATUS_DESCRIPTIONS[s]}
                      </p>
                    </div>
                  </div>
                );
              })}
            </RadioGroup>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setStatusDialogOpen(false)}
              disabled={statusSaving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={
                statusSaving ||
                statusDraft === (detail.status ?? "DRAFT").trim().toUpperCase()
              }
              onClick={() => {
                void (async () => {
                  setStatusSaving(true);
                  try {
                    await patchTaxInvoiceStatus(detail.id, statusDraft);
                    await refreshAfterManual();
                    showToast.success({
                      title: "Status updated",
                      description: `Invoice is now ${statusDraft}.`,
                    });
                    setStatusDialogOpen(false);
                  } catch (e: unknown) {
                    showToast.error({
                      title: "Could not update status",
                      description: axiosErrorMessage(e, "Request failed"),
                    });
                  } finally {
                    setStatusSaving(false);
                  }
                })();
              }}
            >
              {statusSaving ? "Saving…" : "Save status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
