import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import {
  type InvcTrxDto,
  type TaxInvoiceDetail,
  type TaxInvoiceImageNote,
  type TaxInvoiceStatusValue,
  TAX_INVOICE_STATUS_DESCRIPTIONS,
  TAX_INVOICE_STATUS_OPTIONS,
  deleteTaxInvoiceImageNote,
  downloadTaxInvoicePdf,
  getTaxInvoiceById,
  getTaxInvoiceImageNotes,
  getTaxInvoiceTransactions,
  patchTaxInvoiceStatus,
  postTaxInvoiceImageNote,
  putTaxInvoiceImageNote,
} from "@/shared/api/lily-tax-invoice-api";
import { uploadLilyImageFile } from "@/shared/api/lily-image-client";
import {
  formatThb,
  listMemosByInvoice,
  type MemoListItem,
} from "@/shared/api/lily-memo-api";
import { PaymentProofImage } from "@/pages/billing/PaymentProofImage";
import { GenerateReceiptDialog } from "@/pages/billing/GenerateReceiptDialog";
import {
  RECEIPT_VARIANTS,
  type ReceiptVariantId,
} from "@/pages/billing/receipt-variant";
import { TaxInvoicePayDialog } from "@/pages/billing/TaxInvoicePayDialog";
import { ContractDetailDialog } from "@repo/contract-agreement";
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
import { usePermissionAuthorization } from "@repo/admin-access";
import { BILLING_PERM } from "@/pages/billing/billing-permission-codes";
import { InvoiceIssueRequirementsDialog } from "@/pages/billing/InvoiceIssueRequirementsDialog";
import { getTaxInvoiceDetailIssueGaps } from "@/pages/billing/invoice-issue-requirements";
import { InvoicePreview, printInvoiceDocument } from "@/features/billing/component/Invoice";
import { PageHeader } from "@/components/shell/PageHeader";
import type { TaxInvoiceFormValues } from "@/pages/billing/tax-invoice-form.schema";
import {
  Button,
  cn,
  ConfirmAlertModal,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
  FormCheckbox,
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
  useWatch,
} from "@repo/ui";
import { AlertCircle, CheckCircle2, CreditCard, FilePlus2, FileText, Loader2, Pencil, Printer, Trash2 } from "lucide-react";

function statusBadgeClass(status: string | null | undefined) {
  const s = status ?? "";
  if (s === "PAID" || s === "ISSUED") {
    return "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200";
  }
  if (s === "RECORDED") {
    return "bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200";
  }
  if (s === "FINISHED_APPROVAL") {
    return "bg-teal-50 text-teal-800 ring-1 ring-teal-200";
  }
  if (s === "CANCELLED" || s === "FAILED" || s === "REFUNDED") {
    return "bg-rose-50 text-rose-800 ring-1 ring-rose-200";
  }
  if (s === "DRAFT" || s === "PENDING") {
    return "bg-slate-50 text-slate-800 ring-1 ring-slate-200";
  }
  if (s === "PAYMENT_PENDING") {
    return "bg-sky-50 text-sky-800 ring-1 ring-sky-200";
  }
  if (s === "OVERDUE") {
    return "bg-orange-50 text-orange-900 ring-1 ring-orange-200";
  }
  return "bg-amber-50 text-amber-800 ring-1 ring-amber-200";
}

function paymentStatusBadgeClass(paymentStatus: string | null | undefined) {
  const s = (paymentStatus ?? "").toUpperCase();
  if (s === "FULLY_PAID") {
    return "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200";
  }
  if (s === "PARTIAL_PAID") {
    return "bg-amber-50 text-amber-800 ring-1 ring-amber-200";
  }
  return "bg-slate-50 text-slate-700 ring-1 ring-slate-200";
}

function formatPaymentStatusLabel(paymentStatus: string | null | undefined): string {
  const s = (paymentStatus ?? "").toUpperCase();
  if (s === "FULLY_PAID") return "Fully paid";
  if (s === "PARTIAL_PAID") return "Partial paid";
  return "Unpaid";
}

function formatIsoInstant(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

function formatDocumentDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const s = iso.trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) {
    return `${m[3]}/${m[2]}/${m[1]}`;
  }
  return s;
}

function formatMoneyThb(value: string | number | null | undefined): string {
  if (value == null) return "—";
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return String(value);
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 2,
  }).format(n);
}

function PaymentTransactionList({
  rows,
  isReceipt,
}: {
  rows: InvcTrxDto[];
  isReceipt?: boolean;
}) {
  if (rows.length === 0) {
    return (
      <p className="py-2 text-xs text-stone-500">
        No recorded payment transactions yet.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      {rows.map((t) => (
        <div
          key={t.id}
          className="space-y-1.5 rounded-lg border border-stone-200 bg-stone-50/80 p-3 text-xs text-stone-800 shadow-sm"
        >
          <div className="flex items-center justify-between font-semibold">
            <span className="font-mono text-sm text-emerald-700 dark:text-emerald-400">
              {formatMoneyThb(t.amount)}
            </span>
            <span className="rounded bg-stone-200/80 px-2 py-0.5 text-[11px] font-medium text-stone-700">
              {t.paymentDate}
            </span>
          </div>
          {t.paymentMethod ? (
            <div className="text-[11px] text-stone-600">
              <span className="font-medium text-stone-500">Method: </span>
              {t.paymentMethod}
            </div>
          ) : null}
          {t.referenceNumber ? (
            <div className="font-mono text-[11px] text-stone-600">
              <span className="font-sans font-medium text-stone-500">Ref #: </span>
              {t.referenceNumber}
            </div>
          ) : null}
          {t.notes ? (
            <div className="text-[11px] italic text-stone-600">
              &quot;{t.notes}&quot;
            </div>
          ) : null}
          {!isReceipt && t.receiptId ? (
            <div className="flex items-center justify-between border-t border-stone-200/60 pt-1.5">
              <span className="text-[11px] font-medium text-stone-500">Receipt</span>
              <Button
                asChild
                size="sm"
                variant="outline"
                className="h-6 gap-1 border-emerald-300 bg-emerald-50 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
              >
                <Link to={`/billing/generated-receipt/${t.receiptId}`}>
                  <FileText className="size-3 text-emerald-600" />
                  Receipt #{t.receiptNumber || t.receiptId}
                </Link>
              </Button>
            </div>
          ) : null}
          {!isReceipt && t.customerReceiptId ? (
            <div className="flex items-center justify-between border-t border-stone-200/60 pt-1.5">
              <span className="text-[11px] font-medium text-stone-500">
                Customer receipt
              </span>
              <Button
                asChild
                size="sm"
                variant="outline"
                className="h-6 gap-1 border-emerald-300 bg-emerald-50 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
              >
                <Link
                  to={`${RECEIPT_VARIANTS.customer.detailPath}/${t.customerReceiptId}`}
                >
                  <FileText className="size-3 text-emerald-600" />
                  Receipt #{t.customerReceiptNumber || t.customerReceiptId}
                </Link>
              </Button>
            </div>
          ) : null}
          <div className="flex items-center justify-between border-t border-stone-200/60 pt-1.5 text-[10px] text-stone-400">
            <span>TRX #{t.id}</span>
            {t.createdAt ? <span>{formatIsoInstant(t.createdAt)}</span> : null}
          </div>
        </div>
      ))}
    </div>
  );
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
  const s = (status ?? "").trim().toUpperCase();
  return (
    s === "ISSUED" ||
    s === "OVERDUE" ||
    s === "PENDING" ||
    s === "PAYMENT_PENDING" ||
    s === "PAID"
  );
}

const editPaymentProofSchema = z.object({
  file: z.instanceof(File).nullable(),
  note: z.string().optional(),
  removeImage: z.boolean(),
});

type EditPaymentProofFormValues = z.infer<typeof editPaymentProofSchema>;

function EditPaymentProofDialog({
  open,
  onOpenChange,
  taxInvoiceId,
  row,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taxInvoiceId: number;
  row: TaxInvoiceImageNote | null;
  onSaved: () => Promise<void>;
}) {
  const form = useForm<EditPaymentProofFormValues>({
    resolver: zodResolver(editPaymentProofSchema),
    defaultValues: {
      file: null,
      note: "",
      removeImage: false,
    },
  });
  const [pending, setPending] = useState(false);
  const removeImage = useWatch({ control: form.control, name: "removeImage" });
  const hadImage = Boolean(row?.imageUrl?.trim());

  useEffect(() => {
    if (open && row) {
      form.reset({
        file: null,
        note: row.note ?? "",
        removeImage: false,
      });
    }
  }, [open, row, form]);

  useEffect(() => {
    if (removeImage) {
      form.setValue("file", null, { shouldValidate: false });
    }
  }, [removeImage, form]);

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      form.reset({ file: null, note: "", removeImage: false });
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open && row != null} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[min(90vh,640px)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit payment proof</DialogTitle>
          <DialogDescription>
            Update the transfer slip image and/or note. You must keep at least
            one of them.
          </DialogDescription>
        </DialogHeader>
        {row ? (
          <Form {...form}>
            <form
              className="space-y-3"
              onSubmit={form.handleSubmit(async (data) => {
                const noteTrim = (data.note ?? "").trim();
                const willHaveImage =
                  data.file != null || (hadImage && !data.removeImage);
                if (!noteTrim && !willHaveImage) {
                  form.setError("note", {
                    message: "Keep at least a note or an image.",
                  });
                  return;
                }
                setPending(true);
                try {
                  const body: { imageUrl?: string; note: string } = {
                    note: noteTrim,
                  };
                  if (data.file) {
                    body.imageUrl = await uploadLilyImageFile(
                      data.file,
                      "tax-invoice-payments",
                    );
                  } else if (data.removeImage && hadImage) {
                    body.imageUrl = "";
                  }
                  await putTaxInvoiceImageNote(taxInvoiceId, row.id, body);
                  showToast.success({ title: "Payment proof updated" });
                  handleOpenChange(false);
                  await onSaved();
                } catch (e: unknown) {
                  showToast.error({
                    title: "Could not update",
                    description: axiosErrorMessage(e, "Request failed"),
                  });
                } finally {
                  setPending(false);
                }
              })}
            >
              {hadImage && !removeImage ? (
                <div className="space-y-1">
                  <Label className="text-xs text-stone-600">Current image</Label>
                  <div className="overflow-hidden rounded-md border border-stone-200 bg-stone-50">
                    <PaymentProofImage
                      imageUrl={row.imageUrl!}
                      className="block max-h-40 w-full object-contain"
                    />
                  </div>
                </div>
              ) : null}
              {hadImage ? (
                <FormCheckbox
                  form={form}
                  name="removeImage"
                  label="Remove current image"
                  disabled={pending}
                />
              ) : null}
              <FormImageInput
                form={form}
                name="file"
                label={
                  hadImage && !removeImage
                    ? "Replace with new image (optional)"
                    : "Transfer slip (image)"
                }
                disabled={pending || removeImage}
              />
              <FormTextarea
                form={form}
                name="note"
                label="Note"
                disabled={pending}
              />
              <DialogFooter className="gap-2 sm:gap-0">
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => handleOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Saving…
                    </>
                  ) : (
                    "Save changes"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ManualPaymentProofList({
  taxInvoiceId,
  rows,
  onRefresh,
}: {
  taxInvoiceId: number;
  rows: TaxInvoiceImageNote[];
  onRefresh: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<TaxInvoiceImageNote | null>(null);
  const [deleting, setDeleting] = useState<TaxInvoiceImageNote | null>(null);
  const [deletePending, setDeletePending] = useState(false);

  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-stone-200 bg-stone-50/50 px-3 py-4 text-center text-sm text-stone-500">
        No payment proof recorded yet. Use the &quot;Record payment&quot; tab
        to add a transfer slip or note.
      </p>
    );
  }
  return (
    <>
    <ul className="space-y-3">
      {rows.map((row) => (
        <li
          key={row.id}
          className="overflow-hidden rounded-lg border border-stone-200 bg-stone-50/80"
        >
            <div className="flex items-center justify-between gap-2 border-b border-stone-200/80 bg-stone-100/80 px-2 py-1.5">
              <span className="text-[10px] font-medium uppercase tracking-wide text-stone-500">
                Proof
              </span>
              <div className="flex items-center gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  aria-label="Edit payment proof"
                  onClick={() => setEditing(row)}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive hover:text-destructive"
                  aria-label="Delete payment proof"
                  onClick={() => setDeleting(row)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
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
      <EditPaymentProofDialog
        open={editing != null}
        onOpenChange={(o) => {
          if (!o) setEditing(null);
        }}
        taxInvoiceId={taxInvoiceId}
        row={editing}
        onSaved={onRefresh}
      />
      <ConfirmAlertModal
        open={deleting != null}
        onOpenChange={(o) => {
          if (!o) setDeleting(null);
        }}
        title="Remove this payment proof?"
        description="It will be removed from the list (soft delete)."
        confirmLabel="Delete"
        destructive
        pending={deletePending}
        onConfirm={async () => {
          if (!deleting) return;
          setDeletePending(true);
          try {
            await deleteTaxInvoiceImageNote(taxInvoiceId, deleting.id);
            showToast.success({ title: "Payment proof removed" });
            setDeleting(null);
            await onRefresh();
          } catch (e: unknown) {
            showToast.error({
              title: "Could not delete",
              description: axiosErrorMessage(e, "Request failed"),
            });
            throw e;
          } finally {
            setDeletePending(false);
          }
        }}
      />
    </>
  );
}

function TaxInvoiceManualPaymentForm({
  taxInvoiceId,
  invoiceStatus,
  onDone,
}: {
  taxInvoiceId: number;
  invoiceStatus: string | null | undefined;
  onDone: () => Promise<void>;
}) {
  const form = useForm<ManualPaymentFormValues>({
    resolver: zodResolver(manualPaymentFormSchema),
    defaultValues: { file: null, note: "" },
  });
  const [pending, setPending] = useState(false);
  const statusUpper = (invoiceStatus ?? "").trim().toUpperCase();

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
            if (statusUpper === "ISSUED" || statusUpper === "OVERDUE") {
              await patchTaxInvoiceStatus(taxInvoiceId, "PAYMENT_PENDING");
            }
            showToast.success(
              statusUpper === "PAID"
                ? {
                    title: "Payment proof added",
                    description:
                      "Additional proof is saved. Invoice status stays PAID.",
                  }
                : statusUpper === "ISSUED" || statusUpper === "OVERDUE"
                  ? {
                      title: "Manual payment recorded",
                      description:
                        "Invoice status is now PAYMENT_PENDING for review.",
                    }
                  : {
                      title: "Payment proof saved",
                      description: "Proof is attached to this invoice.",
                    },
            );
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
  const { hasPermission, hasAssignedPermission } = usePermissionAuthorization();
  const canEditPaid = hasPermission(BILLING_PERM.editPaid);
  const canForceIssueInvoice = hasAssignedPermission(
    BILLING_PERM.forceIssueInvoice,
  );
  const canForceIssueReceipt = hasAssignedPermission(
    BILLING_PERM.forceIssueReceipt,
  );
  const [issueGapDialogOpen, setIssueGapDialogOpen] = useState(false);
  const [issueGapLines, setIssueGapLines] = useState<string[]>([]);

  const [detail, setDetail] = useState<TaxInvoiceDetail | null>(null);
  const [previewValues, setPreviewValues] =
    useState<TaxInvoiceFormValues | null>(null);
  const [imageNotes, setImageNotes] = useState<TaxInvoiceImageNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [receiptDialogVariant, setReceiptDialogVariant] =
    useState<ReceiptVariantId | null>(null);
  const [transactions, setTransactions] = useState<InvcTrxDto[]>([]);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [statusDraft, setStatusDraft] = useState<TaxInvoiceStatusValue>("DRAFT");
  const [statusSaving, setStatusSaving] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [linkedMemos, setLinkedMemos] = useState<MemoListItem[]>([]);
  const [selectedContractId, setSelectedContractId] = useState<number | null>(
    null,
  );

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
    try {
      setTransactions(await getTaxInvoiceTransactions(invoiceId));
    } catch {
      setTransactions([]);
    }
  }, [invoiceId]);

  useEffect(() => {
    if (!validId) {
      setLinkedMemos([]);
      return;
    }
    let cancelled = false;
    void listMemosByInvoice(invoiceId)
      .then((rows) => {
        if (!cancelled) setLinkedMemos(rows);
      })
      .catch(() => {
        if (!cancelled) setLinkedMemos([]);
      });
    return () => {
      cancelled = true;
    };
  }, [validId, invoiceId]);

  useEffect(() => {
    if (!validId) {
      setLoading(false);
      setError(null);
      setDetail(null);
      setPreviewValues(null);
      setImageNotes([]);
      setTransactions([]);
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
        let trxList: InvcTrxDto[] = [];
        try {
          trxList = await getTaxInvoiceTransactions(invoiceId);
        } catch {
          trxList = [];
        }
        if (!cancelled) {
          setImageNotes(notes);
          setTransactions(trxList);
        }
      } catch (e: unknown) {
        if (!cancelled) {
          setError(axiosErrorMessage(e, "Failed to load tax invoice"));
          setDetail(null);
          setPreviewValues(null);
          setImageNotes([]);
          setTransactions([]);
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
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[
            { label: "Billing & Payment" },
            { label: "Invalid invoice" },
          ]}
          title="Invalid link"
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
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
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[
            { label: "Billing & Payment" },
            { label: "Tax invoice" },
          ]}
          title="Could not load invoice"
        />
        <p className="text-sm text-destructive">{error ?? "Unknown error."}</p>
      </div>
    );
  }

  const titleNo =
    detail.document?.taxInvoiceNumber?.trim() || `Tax invoice #${detail.id}`;
  const detailIsReceipt = isReceiptDocumentTitle(
    detail.document?.documentTitleEn,
  );
  const canForceIssue = detailIsReceipt
    ? canForceIssueReceipt
    : canForceIssueInvoice;

  /** Changing to ISSUED needs company stamp + e-sign unless force-issued (Super permission). */
  const saveStatus = async (
    nextStatus: TaxInvoiceStatusValue,
    forceIssue: boolean,
  ) => {
    const isIssuing =
      nextStatus === "ISSUED" &&
      (detail.status ?? "").trim().toUpperCase() !== "ISSUED";
    if (isIssuing && !forceIssue) {
      const gaps = getTaxInvoiceDetailIssueGaps(detail);
      if (gaps.length > 0) {
        setIssueGapLines(gaps);
        setIssueGapDialogOpen(true);
        return;
      }
    }
    setStatusSaving(true);
    try {
      await patchTaxInvoiceStatus(detail.id, nextStatus, { forceIssue });
      await refreshAfterManual();
      showToast.success({
        title: "Status updated",
        description: forceIssue
          ? `Invoice is now ${nextStatus} (force issued).`
          : `Invoice is now ${nextStatus}.`,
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
  };

  const totalPaidCalculated = transactions.reduce(
    (acc, t) => acc + (Number(t.amount) || 0),
    0,
  );
  const grandTotalNum = Number(detail.grandTotal) || 0;
  const isInvoiceFullyPaidNotMarked =
    ((detail.paymentStatus ?? "").toUpperCase() === "FULLY_PAID" ||
      (totalPaidCalculated >= grandTotalNum && grandTotalNum > 0)) &&
    (detail.status ?? "").toUpperCase() !== "PAID";

  const isPaidInvoice = (detail.status ?? "").toUpperCase() === "PAID";

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Billing & Payment" }, { label: titleNo }]}
        title={detailIsReceipt ? "Invoice & receipt" : "Tax invoice"}
        description="Read-only view — same layout as the issued document preview in the wizard."
        actions={
          <>
            {isInvoiceFullyPaidNotMarked ? (
              <Button
                type="button"
                variant="default"
                disabled={statusSaving}
                className="shrink-0 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                onClick={async () => {
                  setStatusSaving(true);
                  try {
                    await patchTaxInvoiceStatus(detail.id, "PAID");
                    await refreshAfterManual();
                    showToast.success({
                      title: "Status updated to PAID",
                      description:
                        "The invoice status has been changed to PAID. You can now generate a tax invoice / receipt.",
                    });
                  } catch (e: unknown) {
                    showToast.error({
                      title: "Could not update status",
                      description: axiosErrorMessage(e, "Request failed"),
                    });
                  } finally {
                    setStatusSaving(false);
                  }
                }}
              >
                <CheckCircle2 className="size-4" />
                Change status to PAID
              </Button>
            ) : null}
            {(detail.status ?? "").trim().toUpperCase() ===
            "REQUIRED_APPROVAL" ? (
              <Button
                type="button"
                variant="default"
                disabled={statusSaving}
                className="shrink-0 gap-2 bg-teal-600 text-white hover:bg-teal-700"
                onClick={() => void saveStatus("FINISHED_APPROVAL", false)}
              >
                <CheckCircle2 className="size-4" />
                {statusSaving ? "Saving…" : "Finish approval"}
              </Button>
            ) : null}
            {!isInvoiceFullyPaidNotMarked &&
            (detail.status ?? "").toUpperCase() !== "PAID" &&
            (detail.paymentStatus ?? "").toUpperCase() !== "FULLY_PAID" ? (
              <Button
                type="button"
                variant="default"
                className="shrink-0 gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={() => setPayDialogOpen(true)}
              >
                <CreditCard className="size-4" />
                Pay
              </Button>
            ) : null}
            {!detailIsReceipt && transactions.length > 0
              ? [RECEIPT_VARIANTS.customer, RECEIPT_VARIANTS.tax].map(
                  (variant) => (
                    <Button
                      key={variant.id}
                      type="button"
                      variant="outline"
                      className="shrink-0 gap-2"
                      onClick={() => setReceiptDialogVariant(variant.id)}
                    >
                      <FilePlus2 className="size-4" />
                      {variant.generateLabel}
                    </Button>
                  ),
                )
              : null}
            {isTaxInvoiceEditableStatus(detail.status, canEditPaid) ? (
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
            <Button
              type="button"
              variant="outline"
              className="shrink-0 gap-2"
              onClick={() => {
                const title =
                  detail.document?.taxInvoiceNumber?.trim() ||
                  `Invoice #${detail.id}`;
                printInvoiceDocument("tax-invoice-detail-preview", title);
              }}
            >
              <Printer className="size-4" />
              Print
            </Button>
            {isPaidInvoice ? (
              <>
                <Button asChild variant="outline" className="shrink-0">
                  <Link to={`/billing/memos/new?taxInvoiceId=${detail.id}&type=CREDIT`}>
                    Credit note
                  </Link>
                </Button>
                <Button asChild variant="outline" className="shrink-0">
                  <Link to={`/billing/memos/new?taxInvoiceId=${detail.id}&type=DEBIT`}>
                    Debit note
                  </Link>
                </Button>
              </>
            ) : null}
          </>
        }
      />

      {isInvoiceFullyPaidNotMarked && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 shadow-sm dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="flex items-start gap-3">
            <AlertCircle className="size-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold text-sm">
                Invoice is fully paid (Payment status: Fully Paid)
              </p>
              <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                Warning: The invoice status must be changed to <strong>"PAID"</strong> because payment is complete for this invoice and you cannot generate a tax invoice unless the status changes to PAID.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            className="shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white font-medium gap-1.5"
            disabled={statusSaving}
            onClick={async () => {
              setStatusSaving(true);
              try {
                await patchTaxInvoiceStatus(detail.id, "PAID");
                await refreshAfterManual();
                showToast.success({
                  title: "Status updated to PAID",
                  description:
                    "The invoice status has been changed to PAID. You can now generate a tax invoice / receipt.",
                });
              } catch (e: unknown) {
                showToast.error({
                  title: "Could not update status",
                  description: axiosErrorMessage(e, "Request failed"),
                });
              } finally {
                setStatusSaving(false);
              }
            }}
          >
            <CheckCircle2 className="size-4" />
            Change status to PAID
          </Button>
        </div>
      )}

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
            <span
              className={cn(
                "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                paymentStatusBadgeClass(detail.paymentStatus),
              )}
            >
              {formatPaymentStatusLabel(detail.paymentStatus)}
            </span>
            <span className="text-xs text-stone-500">id #{detail.id}</span>
          </div>

          <div className="space-y-3 border-t border-stone-100 pt-3">
            <MetaBlock
              label="Billing date"
              value={
                detail.billingDate
                  ? formatDocumentDate(detail.billingDate)
                  : detail.document?.billingDate?.trim() ||
                    detail.document?.documentDate?.trim() ||
                    "—"
              }
            />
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
            {detail.appliedCreditAmount != null &&
            Number(detail.appliedCreditAmount) > 0 ? (
              <MetaBlock
                label="Credit notes applied (THB)"
                value={Number(detail.appliedCreditAmount).toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
                mono
              />
            ) : null}
            {detail.totalPaid != null ? (
              <MetaBlock
                label="Total paid (THB)"
                value={Number(detail.totalPaid).toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
                mono
              />
            ) : null}
            {detail.remainingAmount != null ? (
              <MetaBlock
                label="Remaining balance (THB)"
                value={Number(detail.remainingAmount).toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
                mono
              />
            ) : null}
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
            {detail.entityType === "SERVICE_CONTRACT" &&
            detail.entityId != null &&
            detail.entityId > 0 ? (
              <button
                type="button"
                onClick={() => setSelectedContractId(detail.entityId!)}
                className="inline-block text-left text-sm font-medium text-primary hover:underline cursor-pointer"
              >
                Open service contract
              </button>
            ) : null}
            {detail.entityType === "RENTAL_CONTRACT" &&
            detail.entityId != null &&
            detail.entityId > 0 ? (
              <Link
                to={`/rental-service/${detail.entityId}`}
                className="inline-block text-sm font-medium text-primary hover:underline"
              >
                Open rental contract
              </Link>
            ) : null}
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
              <Tabs
                defaultValue={transactions.length > 0 ? "trx" : "record"}
                className="w-full"
              >
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="trx" className="text-xs">
                    Payments
                    {transactions.length > 0 ? (
                      <span className="ml-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                        {transactions.length}
                      </span>
                    ) : null}
                  </TabsTrigger>
                  <TabsTrigger value="record" className="text-xs">
                    Record slip
                  </TabsTrigger>
                  <TabsTrigger value="proof" className="text-xs">
                    Slips
                    {imageNotes.length > 0 ? (
                      <span className="ml-1 rounded-full bg-stone-200 px-1.5 py-0.5 text-[10px] font-semibold text-stone-700">
                        {imageNotes.length}
                      </span>
                    ) : null}
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="trx" className="mt-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-stone-600">
                      Transactions ({transactions.length})
                    </span>
                    {(detail.status ?? "").toUpperCase() !== "PAID" &&
                    (detail.paymentStatus ?? "").toUpperCase() !== "FULLY_PAID" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 gap-1 border-emerald-300 text-xs text-emerald-700 hover:bg-emerald-50"
                        onClick={() => setPayDialogOpen(true)}
                      >
                        <CreditCard className="size-3.5" />
                        Pay
                      </Button>
                    ) : null}
                  </div>
                  <PaymentTransactionList
                    rows={transactions}
                    isReceipt={detailIsReceipt}
                  />
                </TabsContent>
                <TabsContent value="record" className="mt-3 space-y-2">
                  <p className="text-xs text-stone-500">
                    {detail.status?.trim().toUpperCase() === "PAID"
                      ? "Upload another transfer slip or add a note. The invoice stays PAID."
                      : "Upload a transfer slip (drag-and-drop or click) and/or a note. Unpaid invoices move to PAYMENT_PENDING for review."}
                  </p>
                  <TaxInvoiceManualPaymentForm
                    taxInvoiceId={detail.id}
                    invoiceStatus={detail.status}
                    onDone={refreshAfterManual}
                  />
                </TabsContent>
                <TabsContent value="proof" className="mt-3">
                  <ManualPaymentProofList
                    taxInvoiceId={detail.id}
                    rows={imageNotes}
                    onRefresh={refreshAfterManual}
                  />
                </TabsContent>
              </Tabs>
            </div>
          ) : (
            <>
              {transactions.length > 0 ? (
                <div className="space-y-2 border-t border-stone-100 pt-3">
                  <div className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                    Payment Transactions (TRX)
                  </div>
                  <PaymentTransactionList
                    rows={transactions}
                    isReceipt={detailIsReceipt}
                  />
                </div>
              ) : null}
              {imageNotes.length > 0 ? (
                <div className="space-y-2 border-t border-stone-100 pt-3">
                  <div className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                    Manual payment proof
                  </div>
                  <ManualPaymentProofList
                    taxInvoiceId={detail.id}
                    rows={imageNotes}
                    onRefresh={refreshAfterManual}
                  />
                </div>
              ) : null}
            </>
          )}
        </aside>

        <div className="min-w-0 overflow-auto rounded-xl border border-stone-200 bg-stone-50/80 p-3 shadow-inner sm:p-4">
          <div className="mx-auto w-full max-w-[880px] overflow-auto">
            <InvoicePreview
              id="tax-invoice-detail-preview"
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
                  <Label
                    key={s}
                    htmlFor={sid}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-lg border bg-white p-3 transition-colors",
                      selected
                        ? "border-stone-400 bg-stone-50 ring-1 ring-stone-300/80"
                        : "border-stone-200 hover:border-stone-300",
                    )}
                  >
                    <RadioGroupItem value={s} id={sid} className="mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <span className="text-sm font-semibold text-stone-900">
                        {s}
                      </span>
                      <p className="mt-0.5 text-xs leading-snug text-stone-600">
                        {TAX_INVOICE_STATUS_DESCRIPTIONS[s]}
                      </p>
                    </div>
                  </Label>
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
              onClick={() => void saveStatus(statusDraft, false)}
            >
              {statusSaving ? "Saving…" : "Save status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <InvoiceIssueRequirementsDialog
        open={issueGapDialogOpen}
        onOpenChange={setIssueGapDialogOpen}
        lines={issueGapLines}
        documentLabel={detailIsReceipt ? "receipt" : "invoice"}
        onForceIssue={
          canForceIssue ? () => void saveStatus("ISSUED", true) : undefined
        }
      />

      {linkedMemos.length > 0 ? (
        <div className="rounded-xl border p-4">
          <h2 className="mb-2 text-sm font-medium">Credit / debit notes</h2>
          <ul className="space-y-1 text-sm">
            {linkedMemos.map((memo) => (
              <li key={memo.id}>
                <Link className="hover:underline" to={`/billing/memos/${memo.id}`}>
                  {memo.memoNumber || `Draft #${memo.id}`}
                </Link>
                {" · "}
                {memo.memoType === "CREDIT" ? "Credit" : "Debit"}
                {" · "}
                {memo.status}
                {" · "}
                <span className="font-mono">{formatThb(memo.grandTotal)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {receiptDialogVariant ? (
        <GenerateReceiptDialog
          open
          onOpenChange={(open) => {
            if (!open) setReceiptDialogVariant(null);
          }}
          variant={receiptDialogVariant}
          invoiceId={detail.id}
          invoiceNumber={detail.document?.taxInvoiceNumber}
          transactions={transactions}
        />
      ) : null}

      <TaxInvoicePayDialog
        open={payDialogOpen}
        onOpenChange={setPayDialogOpen}
        invoiceId={detail.id}
        invoiceNumber={detail.document?.taxInvoiceNumber}
        grandTotal={detail.grandTotal}
        defaultAmount={
          detail.remainingAmount != null && Number(detail.remainingAmount) > 0
            ? detail.remainingAmount
            : detail.grandTotal
        }
        invoiceStatus={detail.status}
        customerName={detail.customer?.name}
        onSuccess={async () => {
          await refreshAfterManual();
        }}
      />

      {selectedContractId != null ? (
        <ContractDetailDialog
          open={selectedContractId != null}
          onOpenChange={(open) => {
            if (!open) setSelectedContractId(null);
          }}
          contractId={selectedContractId}
        />
      ) : null}
    </div>
  );
}
