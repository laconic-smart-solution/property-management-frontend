import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import { saveTaxInvoiceDraft, submitTaxInvoice } from "./tax-invoice-draft-api";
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
  FormDmyDateInput,
  FormImageInput,
  FormMoneyInput,
  FormTextInput,
  FormTextarea,
  FormThaiTaxIdInput,
  FormSelect,
  showToast,
  Skeleton,
  Stepper,
  StepperContent,
  StepperItem,
  StepperNav,
  StepperPanel,
  StepperSeparator,
  StepperTrigger,
  useFieldArray,
  useForm,
  useWatch,
  zodResolver,
  type Resolver,
} from "@repo/ui";
import {
  Building2,
  Calculator,
  Check,
  FileText,
  ListOrdered,
  PenLine,
  UserRound,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { InvoicePreview } from "@/features/billing/component/Invoice";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import {
  getTaxInvoiceById,
  type TaxInvoiceDetail,
} from "@/shared/api/lily-tax-invoice-api";
import {
  normalizeLilyImageFileUrl,
  uploadLilyImageFile,
} from "@/shared/api/lily-image-client";
import { getTaxInvoiceFormDefaults } from "./tax-invoice-form.defaults";
import {
  INVOICE_UNIT_OPTIONS,
  taxInvoiceFormSchema,
  type TaxInvoiceFormValues,
} from "./tax-invoice-form.schema";
import { mapTaxInvoiceDetailToFormValues } from "./tax-invoice-detail-mapper";
import {
  fetchTaxInvoicePrefill,
  mergeTaxInvoicePrefill,
  type TaxInvoicePrefillPayload,
} from "./tax-invoice-prefill";
import {
  getTaxInvoiceStepsWithValidationErrors,
  TAX_INVOICE_STEP_FIELD_PATHS,
  TAX_INVOICE_STEP_META,
} from "./tax-invoice-form.steps";
import {
  computeTaxInvoiceTotals,
  lineAmount,
  roundMoney,
} from "./tax-invoice-form.totals";
import {
  formatTaxInvoiceEntitySummary,
  isTaxInvoiceEditableStatus,
  isTaxInvoiceEntityType,
  parseTaxInvoiceSourceFromSearchParams,
  TAX_INVOICE_ENTITY_TYPE_LABEL,
} from "./tax-invoice-entity";
import {
  applyLockedDocumentTitles,
  isReceiptDocumentTitle,
  type TaxInvoiceDocumentKind,
} from "./tax-invoice-document-kind";
import { LilyAuthenticatedFileImage } from "./LilyAuthenticatedFileImage";

const STEPS = 6;

/** Lily file URLs need authenticated blob load (same as unit gallery), not raw {@code img src}. */
function taxInvoiceBrandingRemotePreview(url: string) {
  return (
    <LilyAuthenticatedFileImage
      source={url}
      alt=""
      className="w-full"
      imgClassName="mx-auto max-h-40 w-auto max-w-full rounded-md object-contain"
      minHeightClass="min-h-[80px]"
    />
  );
}

function formatThb(n: number): string {
  return new Intl.NumberFormat("en-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export type TaxInvoiceFormPageProps = {
  /** `invoice` = ORIGINAL INVOICE; `receipt` = ORIGINAL INVOICE&RECEIPT (+ Received by). */
  documentKind?: TaxInvoiceDocumentKind;
};

export function TaxReceiptFormPage() {
  return <TaxInvoiceFormPage documentKind="receipt" />;
}

export function TaxInvoiceFormPage({
  documentKind: documentKindProp = "invoice",
}: TaxInvoiceFormPageProps = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeStep, setActiveStep] = useState(1);
  const [prefillPayload, setPrefillPayload] =
    useState<TaxInvoicePrefillPayload | null>(null);
  const [savedDraftId, setSavedDraftId] = useState<number | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewValues, setPreviewValues] =
    useState<TaxInvoiceFormValues | null>(null);
  /** Draft id returned from the save that immediately preceded opening the preview (used for submit). */
  const [issueDraftId, setIssueDraftId] = useState<number | null>(null);
  const [issuing, setIssuing] = useState(false);
  const [editDetail, setEditDetail] = useState<TaxInvoiceDetail | null>(null);
  const [editLoadError, setEditLoadError] = useState<string | null>(null);
  const [editLoading, setEditLoading] = useState(false);

  const draftIdFromUrl = useMemo(() => {
    const raw = searchParams.get("draftId")?.trim();
    if (!raw || !/^\d+$/.test(raw)) {
      return null;
    }
    const n = Number(raw);
    return n > 0 ? n : null;
  }, [searchParams]);

  useEffect(() => {
    if (draftIdFromUrl != null) {
      setSavedDraftId(draftIdFromUrl);
    }
  }, [draftIdFromUrl]);

  useEffect(() => {
    if (draftIdFromUrl == null) {
      setEditDetail(null);
      setEditLoadError(null);
      setEditLoading(false);
      return;
    }
    let cancelled = false;
    setEditLoading(true);
    setEditLoadError(null);
    setEditDetail(null);
    void (async () => {
      try {
        const d = await getTaxInvoiceById(draftIdFromUrl);
        if (cancelled) return;
        if (!isTaxInvoiceEditableStatus(d.status)) {
          setEditLoadError(
            `This invoice cannot be edited here (status: ${d.status ?? "unknown"}). Only draft, pending, or issued invoices can be opened in the editor.`,
          );
          setEditDetail(null);
        } else {
          setEditDetail(d);
        }
      } catch (e: unknown) {
        if (!cancelled) {
          setEditLoadError(axiosErrorMessage(e, "Failed to load tax invoice"));
          setEditDetail(null);
        }
      } finally {
        if (!cancelled) setEditLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [draftIdFromUrl]);

  useEffect(() => {
    const id = prefillPayload?.existingTaxInvoiceDraftId;
    if (id == null || !Number.isFinite(id) || id <= 0) {
      return;
    }
    setSavedDraftId(id);
    const cur = searchParams.get("draftId");
    if (cur === String(id)) {
      return;
    }
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("draftId", String(id));
        return next;
      },
      { replace: true },
    );
  }, [
    prefillPayload?.existingTaxInvoiceDraftId,
    searchParams,
    setSearchParams,
  ]);

  const resolvedSource = useMemo(
    () => parseTaxInvoiceSourceFromSearchParams(searchParams),
    [searchParams],
  );

  useEffect(() => {
    if (draftIdFromUrl != null) {
      setPrefillPayload(null);
      return;
    }
    if (resolvedSource?.entityType !== "CUSTOMER_BOOKING") {
      setPrefillPayload(null);
      return;
    }
    const bookingId = resolvedSource.entityId;
    const bookingReference =
      searchParams.get("bookingReference")?.trim() ?? undefined;
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchTaxInvoicePrefill({
          bookingId,
          bookingReference,
        });
        if (!cancelled) setPrefillPayload(data);
      } catch (e) {
        if (!cancelled) {
          setPrefillPayload(null);
          showToast.error({
            title: "Prefill failed",
            description:
              e instanceof Error
                ? e.message
                : "Could not load booking from Lily.",
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [draftIdFromUrl, resolvedSource, searchParams]);

  const entityContextKey = useMemo(
    () =>
      editDetail != null
        ? `edit:${editDetail.id}|${editDetail.templateRevision ?? ""}|${editDetail.status ?? ""}`
        : resolvedSource
          ? `${resolvedSource.entityType}:${resolvedSource.entityId}|${searchParams.get("bookingReference")?.trim() ?? ""}`
          : `manual|${searchParams.get("bookingReference")?.trim() ?? ""}`,
    [editDetail, resolvedSource, searchParams],
  );

  const resolvedDocumentKind = useMemo((): TaxInvoiceDocumentKind => {
    if (editDetail != null) {
      return isReceiptDocumentTitle(editDetail.document?.documentTitleEn)
        ? "receipt"
        : "invoice";
    }
    return documentKindProp;
  }, [editDetail, documentKindProp]);

  const defaultValues = useMemo(() => {
    if (editDetail != null) {
      return mapTaxInvoiceDetailToFormValues(editDetail);
    }
    const base = getTaxInvoiceFormDefaults({
      linkedBookingReference: searchParams.get("bookingReference"),
      linkedBookingId:
        resolvedSource?.entityType === "CUSTOMER_BOOKING"
          ? String(resolvedSource.entityId)
          : searchParams.get("bookingId"),
      entityType: resolvedSource?.entityType ?? "CUSTOMER_BOOKING",
      entityId: resolvedSource?.entityId,
      documentKind: documentKindProp,
    });
    const merged = prefillPayload
      ? mergeTaxInvoicePrefill(base, prefillPayload)
      : base;
    return applyLockedDocumentTitles(merged, documentKindProp);
  }, [
    editDetail,
    entityContextKey,
    prefillPayload,
    resolvedSource,
    searchParams,
    documentKindProp,
  ]);

  const form = useForm<TaxInvoiceFormValues>({
    defaultValues,
    resolver: zodResolver(
      taxInvoiceFormSchema,
    ) as unknown as Resolver<TaxInvoiceFormValues>,
    mode: "onBlur",
  });

  const {
    control,
    setValue,
    getValues,
    handleSubmit,
    reset,
    trigger,
    formState,
  } = form;
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  const formSnapshot = useWatch({ control }) as TaxInvoiceFormValues;
  const hasAnyFieldError = Object.keys(formState.errors).length > 0;
  const revealStepIssueBadges =
    formState.isDirty ||
    formState.submitCount > 0 ||
    activeStep > 1 ||
    hasAnyFieldError;
  const stepsWithErrors = useMemo(() => {
    if (!revealStepIssueBadges) {
      return new Set<number>();
    }
    return getTaxInvoiceStepsWithValidationErrors(formSnapshot);
  }, [formSnapshot, revealStepIssueBadges]);

  const entityTypeWatch = useWatch({ control, name: "entityType" });
  const entityIdWatch = useWatch({ control, name: "entityId" });
  const entitySourceSummary = useMemo(() => {
    const type = entityTypeWatch;
    const id =
      typeof entityIdWatch === "number"
        ? entityIdWatch
        : entityIdWatch != null && entityIdWatch !== ""
          ? Number(entityIdWatch)
          : NaN;
    if (!isTaxInvoiceEntityType(type) || !Number.isFinite(id) || id < 1) {
      return null;
    }
    return { label: TAX_INVOICE_ENTITY_TYPE_LABEL[type], id };
  }, [entityTypeWatch, entityIdWatch]);
  const itemsWatch = useWatch({ control, name: "items" });
  const discountWatch = useWatch({ control, name: "discount" });
  const vatWatch = useWatch({ control, name: "vatPercent" });
  const sellerLogoFile = useWatch({ control, name: "seller.logoFile" });
  const sellerStampFile = useWatch({ control, name: "seller.stampFile" });
  const sellerLogoUrl = useWatch({ control, name: "seller.logoUrl" });
  const sellerStampImageUrl = useWatch({
    control,
    name: "seller.stampImageUrl",
  });
  const subtotalW = useWatch({ control, name: "subtotal" });
  const beforeVatW = useWatch({ control, name: "beforeVat" });
  const vatAmountW = useWatch({ control, name: "vatAmount" });
  const grandTotalW = useWatch({ control, name: "grandTotal" });
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingStamp, setUploadingStamp] = useState(false);

  useEffect(() => {
    reset(defaultValues, { keepDirtyValues: false, keepErrors: false });
  }, [defaultValues, reset]);

  useEffect(() => {
    if (!(sellerLogoFile instanceof File)) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        setUploadingLogo(true);
        const fileUrl = await uploadLilyImageFile(
          sellerLogoFile,
          "tax-invoice-assets/logo",
        );
        if (cancelled) return;
        setValue("seller.logoUrl", normalizeLilyImageFileUrl(fileUrl), {
          shouldDirty: true,
          shouldValidate: false,
        });
        setValue("seller.logoFile", null, {
          shouldDirty: true,
          shouldValidate: false,
        });
        showToast.success({
          title: "Company logo uploaded",
        });
      } catch (e) {
        if (cancelled) return;
        showToast.error({
          title: "Could not upload logo",
          description: e instanceof Error ? e.message : "Unknown error",
        });
      } finally {
        if (!cancelled) setUploadingLogo(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sellerLogoFile, setValue]);

  useEffect(() => {
    if (!(sellerStampFile instanceof File)) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        setUploadingStamp(true);
        const fileUrl = await uploadLilyImageFile(
          sellerStampFile,
          "tax-invoice-assets/stamp",
        );
        if (cancelled) return;
        setValue("seller.stampImageUrl", normalizeLilyImageFileUrl(fileUrl), {
          shouldDirty: true,
          shouldValidate: false,
        });
        setValue("seller.stampFile", null, {
          shouldDirty: true,
          shouldValidate: false,
        });
        showToast.success({
          title: "Company stamp uploaded",
        });
      } catch (e) {
        if (cancelled) return;
        showToast.error({
          title: "Could not upload stamp",
          description: e instanceof Error ? e.message : "Unknown error",
        });
      } finally {
        if (!cancelled) setUploadingStamp(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sellerStampFile, setValue]);

  useEffect(() => {
    if (entityTypeWatch === "CUSTOMER_BOOKING") {
      const id = Number(entityIdWatch);
      if (!Number.isFinite(id) || id <= 0) {
        return;
      }
      const cur = getValues("document.linkedBookingId")?.trim() ?? "";
      if (cur !== String(id)) {
        setValue("document.linkedBookingId", String(id), {
          shouldValidate: false,
          shouldDirty: true,
        });
      }
      return;
    }
    if (entityTypeWatch === "SERVICE_OFFER") {
      const ref = getValues("document.linkedBookingReference")?.trim() ?? "";
      const lid = getValues("document.linkedBookingId")?.trim() ?? "";
      if (ref !== "" || lid !== "") {
        setValue("document.linkedBookingReference", "", {
          shouldValidate: false,
          shouldDirty: true,
        });
        setValue("document.linkedBookingId", "", {
          shouldValidate: false,
          shouldDirty: true,
        });
      }
    }
  }, [entityTypeWatch, entityIdWatch, getValues, setValue]);

  // Keep line amounts, row numbers, and summary totals in sync (template auto-calculations).
  useEffect(() => {
    if (!Array.isArray(itemsWatch)) {
      return;
    }
    const discount = roundMoney(Number(discountWatch) || 0);
    const vatPercent = Number(vatWatch);
    const safeVat = Number.isFinite(vatPercent) ? vatPercent : 0;

    itemsWatch.forEach((row, i) => {
      const q = Number(row?.quantity) || 0;
      const p = Number(row?.unitPrice) || 0;
      const amount = lineAmount(q, p);
      const no = i + 1;
      if (getValues(`items.${i}.amount`) !== amount) {
        setValue(`items.${i}.amount`, amount, {
          shouldDirty: true,
          shouldValidate: false,
        });
      }
      if (getValues(`items.${i}.no`) !== no) {
        setValue(`items.${i}.no`, no, {
          shouldDirty: true,
          shouldValidate: false,
        });
      }
    });

    const rowsForTotal = (itemsWatch as TaxInvoiceFormValues["items"]).map(
      (row, i) => ({
        ...row,
        no: i + 1,
        quantity: Number(row?.quantity) || 0,
        unitPrice: Number(row?.unitPrice) || 0,
        amount: lineAmount(
          Number(row?.quantity) || 0,
          Number(row?.unitPrice) || 0,
        ),
      }),
    );
    const totals = computeTaxInvoiceTotals({
      items: rowsForTotal,
      discount,
      vatPercent: safeVat,
    });
    (["subtotal", "beforeVat", "vatAmount", "grandTotal"] as const).forEach(
      (k) => {
        if (getValues(k) !== totals[k]) {
          setValue(k, totals[k], { shouldValidate: false, shouldDirty: true });
        }
      },
    );
  }, [discountWatch, getValues, itemsWatch, setValue, vatWatch]);

  const goBack = useCallback(() => {
    if (activeStep <= 1) {
      return;
    }
    setActiveStep((s) => s - 1);
  }, [activeStep]);

  const persistTaxInvoiceDraft = useCallback(
    async (successToast: "manual" | "progress") => {
      const wasUpdate = savedDraftId != null;
      const data = await saveTaxInvoiceDraft(getValues(), savedDraftId);
      setSavedDraftId(data.id);
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          p.set("draftId", String(data.id));
          return p;
        },
        { replace: true },
      );
      if (successToast === "manual") {
        showToast.success({
          title: wasUpdate ? "Draft updated" : "Draft saved",
          description: `Lily tax invoice id ${data.id}. This page link now includes draftId for later edits.`,
        });
      } else {
        showToast.success({
          title: "Progress saved",
          description: `Draft #${data.id}`,
        });
      }
      return data.id;
    },
    [getValues, savedDraftId, setSearchParams],
  );

  const handlePersistDraftFailure = useCallback(
    (e: unknown, context: "manual" | "nav") => {
      const conflict = e as Error & { existingTaxInvoiceId?: number };
      if (
        typeof conflict.existingTaxInvoiceId === "number" &&
        conflict.existingTaxInvoiceId > 0
      ) {
        setSavedDraftId(conflict.existingTaxInvoiceId);
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.set("draftId", String(conflict.existingTaxInvoiceId));
            return next;
          },
          { replace: true },
        );
        showToast.error({
          title: "Invoice already exists for this source",
          description:
            context === "manual"
              ? `${conflict.message} Draft id ${conflict.existingTaxInvoiceId} is now selected — press “Update draft” to save.`
              : `${conflict.message} Draft id ${conflict.existingTaxInvoiceId} is selected — adjust the form or use Save draft.`,
        });
        return;
      }
      showToast.error({
        title:
          context === "manual"
            ? "Could not save draft"
            : "Could not save progress",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    },
    [setSearchParams],
  );

  const goNext = useCallback(async () => {
    const paths = TAX_INVOICE_STEP_FIELD_PATHS[activeStep - 1];
    if (paths) {
      const ok = await trigger(paths, { shouldFocus: true });
      if (!ok) {
        return;
      }
    }
    setSavingDraft(true);
    try {
      await persistTaxInvoiceDraft("progress");
      setActiveStep((s) => Math.min(STEPS, s + 1));
    } catch (e) {
      handlePersistDraftFailure(e, "nav");
    } finally {
      setSavingDraft(false);
    }
  }, [activeStep, handlePersistDraftFailure, persistTaxInvoiceDraft, trigger]);

  const onSubmitForPreview = handleSubmit(
    async (values) => {
      try {
        const data = await saveTaxInvoiceDraft(values, savedDraftId);
        setSavedDraftId(data.id);
        setIssueDraftId(data.id);
        setSearchParams(
          (prev) => {
            const p = new URLSearchParams(prev);
            p.set("draftId", String(data.id));
            return p;
          },
          { replace: true },
        );
        setPreviewValues(values);
        setPreviewOpen(true);
      } catch (e) {
        const conflict = e as Error & { existingTaxInvoiceId?: number };
        if (
          typeof conflict.existingTaxInvoiceId === "number" &&
          conflict.existingTaxInvoiceId > 0
        ) {
          setSavedDraftId(conflict.existingTaxInvoiceId);
          setIssueDraftId(conflict.existingTaxInvoiceId);
          setSearchParams(
            (prev) => {
              const next = new URLSearchParams(prev);
              next.set("draftId", String(conflict.existingTaxInvoiceId));
              return next;
            },
            { replace: true },
          );
          showToast.error({
            title: "Invoice already exists for this source",
            description: `${conflict.message} Draft id ${conflict.existingTaxInvoiceId} is selected — adjust the form and try again.`,
          });
        } else {
          showToast.error({
            title: "Could not save draft for preview",
            description: e instanceof Error ? e.message : "Unknown error",
          });
        }
      }
    },
    () => {
      showToast.error({
        title: "Check required fields",
        description:
          "Fix validation errors on earlier steps, then return here.",
      });
    },
  );

  const onConfirmIssue = useCallback(async () => {
    if (!previewValues) {
      return;
    }
    const draftId = issueDraftId ?? savedDraftId;
    setIssuing(true);
    try {
      const data = await submitTaxInvoice(previewValues, draftId);
      setPreviewOpen(false);
      setPreviewValues(null);
      setIssueDraftId(null);
      showToast.success({
        title: "Tax invoice issued",
        description: `Lily tax invoice id ${data.id} with status ISSUED.`,
      });
    } catch (e) {
      const conflict = e as Error & { existingTaxInvoiceId?: number };
      if (
        typeof conflict.existingTaxInvoiceId === "number" &&
        conflict.existingTaxInvoiceId > 0
      ) {
        setSavedDraftId(conflict.existingTaxInvoiceId);
        setIssueDraftId(conflict.existingTaxInvoiceId);
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.set("draftId", String(conflict.existingTaxInvoiceId));
            return next;
          },
          { replace: true },
        );
        showToast.error({
          title: "Invoice already exists for this source",
          description: `${conflict.message} Draft id ${conflict.existingTaxInvoiceId} — adjust and try Confirm again.`,
        });
      } else {
        showToast.error({
          title: "Issue failed",
          description: e instanceof Error ? e.message : "Unknown error",
        });
      }
    } finally {
      setIssuing(false);
    }
  }, [issueDraftId, previewValues, savedDraftId, setSearchParams]);

  const onSaveDraft = useCallback(async () => {
    setSavingDraft(true);
    try {
      await persistTaxInvoiceDraft("manual");
    } catch (e) {
      handlePersistDraftFailure(e, "manual");
    } finally {
      setSavingDraft(false);
    }
  }, [handlePersistDraftFailure, persistTaxInvoiceDraft]);

  const submitDisabled = formState.isSubmitting || savingDraft || issuing;

  const handleFormSubmit = useCallback(
    (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (activeStep !== STEPS) {
        return;
      }
      void onSubmitForPreview(e);
    },
    [activeStep, onSubmitForPreview],
  );

  const closePreview = useCallback(() => {
    setPreviewOpen(false);
    setPreviewValues(null);
    setIssueDraftId(null);
  }, []);

  if (draftIdFromUrl != null && editLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-2/3 max-w-md" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (draftIdFromUrl != null && editLoadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[
            { label: "Billing & Payment" },
            { label: "Billing document" },
          ]}
          title="Cannot edit this document"
        />
        <p className="text-sm text-destructive">{editLoadError}</p>
        <Button variant="outline" asChild>
          <Link to="/billing">Back to invoices</Link>
        </Button>
      </div>
    );
  }

  const isEditingExisting = editDetail != null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          breadcrumbs={[
            { label: "Billing & Payment" },
            {
              label: isEditingExisting
                ? resolvedDocumentKind === "receipt"
                  ? "Edit receipt"
                  : "Edit tax invoice"
                : resolvedDocumentKind === "receipt"
                  ? "Create receipt"
                  : "Create tax invoice",
            },
          ]}
          title={
            isEditingExisting
              ? resolvedDocumentKind === "receipt"
                ? "Edit invoice & receipt"
                : "Edit tax invoice"
              : resolvedDocumentKind === "receipt"
                ? "New invoice & receipt"
                : "New tax invoice"
          }
          description={
            isEditingExisting
              ? `Updating Lily document #${editDetail.id} (${editDetail.status ?? "—"}). Save draft or review & issue when ready.`
              : "Thai B2B/B2C template: seller, customer, line items, VAT, remarks, and signature blocks. Save anytime as a Lily draft (no need to finish every step)."
          }
        />
        <Button variant="outline" asChild className="shrink-0">
          <Link to="/billing">Back to invoices</Link>
        </Button>
      </div>

      {editDetail ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
          <span className="font-semibold">
            Editing{" "}
            {resolvedDocumentKind === "receipt" ? "receipt " : "invoice "}
          </span>
          <span className="font-mono">#{editDetail.id}</span>
          {editDetail.document?.taxInvoiceNumber?.trim() ? (
            <>
              {" "}
              ·{" "}
              <span className="font-medium">
                {editDetail.document.taxInvoiceNumber.trim()}
              </span>
            </>
          ) : null}
          <span className="text-amber-900/90">
            {" "}
            —{" "}
            {formatTaxInvoiceEntitySummary(
              editDetail.entityType,
              editDetail.entityId ?? null,
              {
                bookingId: editDetail.bookingId,
                linkedBookingReference:
                  editDetail.document?.linkedBookingReference,
              },
            )}
          </span>
        </div>
      ) : resolvedSource ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
          <span className="font-semibold">Invoice source: </span>
          {TAX_INVOICE_ENTITY_TYPE_LABEL[resolvedSource.entityType]} · id{" "}
          <span className="font-mono">{resolvedSource.entityId}</span>
          {resolvedSource.entityType === "CUSTOMER_BOOKING" ? (
            <span className="text-amber-900/90">
              {" "}
              — customer and lines can be pre-filled from Lily when available.
            </span>
          ) : (
            <span className="text-amber-900/90">
              {" "}
              — fill seller, customer, and line items manually (no booking
              prefill).
            </span>
          )}
        </div>
      ) : !draftIdFromUrl ? (
        <div className="rounded-lg border border-stone-200 bg-stone-50/90 px-4 py-3 text-sm text-stone-700">
          Choose the <strong className="font-medium">entity type</strong> and{" "}
          <strong className="font-medium">entity id</strong> in the Document
          step, or open this page with{" "}
          <code className="rounded bg-white px-1 py-0.5 font-mono text-xs">
            ?entityType=SERVICE_OFFER&amp;entityId=…
          </code>{" "}
          or legacy{" "}
          <code className="rounded bg-white px-1 py-0.5 font-mono text-xs">
            ?bookingId=…
          </code>{" "}
          for a customer booking.
        </div>
      ) : null}

      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <Stepper
          className="mb-8"
          value={activeStep}
          onValueChange={setActiveStep}
          orientation="horizontal"
        >
          <StepperNav className="w-full max-w-4xl gap-0">
            {TAX_INVOICE_STEP_META.map((meta, i) => {
              const n = i + 1;
              const hasErr = stepsWithErrors.has(n);
              const isPast = n < activeStep;
              const isActive = n === activeStep;
              const stepTitle = hasErr
                ? `${meta.title} — fix required fields in this section`
                : `Go to ${meta.title}`;
              return (
                <StepperItem key={meta.title} step={n}>
                  <StepperTrigger
                    type="button"
                    title={stepTitle}
                    aria-invalid={hasErr}
                    className="flex max-w-[140px] min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-center transition-colors hover:bg-stone-50 focus-visible:bg-stone-50"
                  >
                    <span className="inline-flex size-8 items-center justify-center">
                      {hasErr ? (
                        <span
                          className={cn(
                            "flex size-7 items-center justify-center rounded-full bg-rose-600 text-white shadow-sm ring-2 ring-rose-600/25",
                            isActive &&
                              "ring-amber-400/80 ring-offset-2 ring-offset-white",
                          )}
                          aria-hidden
                        >
                          <X
                            className="size-3.5"
                            strokeWidth={2.5}
                            aria-hidden
                          />
                        </span>
                      ) : isPast ? (
                        <span className="flex size-7 items-center justify-center rounded-full bg-emerald-600 text-white">
                          <Check className="size-3.5" aria-hidden />
                        </span>
                      ) : isActive ? (
                        <span className="flex size-7 items-center justify-center rounded-full bg-[#D49A42] text-white text-xs font-semibold shadow-sm">
                          {n}
                        </span>
                      ) : (
                        <span className="flex size-7 items-center justify-center rounded-full border border-stone-200 bg-stone-50 text-stone-500 text-xs font-medium">
                          {n}
                        </span>
                      )}
                    </span>
                    <span
                      className={cn(
                        "line-clamp-2 text-xs font-medium",
                        hasErr ? "text-rose-800" : "text-stone-800",
                      )}
                    >
                      {meta.title}
                    </span>
                  </StepperTrigger>
                  {i < TAX_INVOICE_STEP_META.length - 1 ? (
                    <StepperSeparator
                      className={cn(
                        "mx-1 flex-1",
                        hasErr || stepsWithErrors.has(n + 1)
                          ? "bg-rose-200"
                          : "bg-stone-200",
                      )}
                    />
                  ) : null}
                </StepperItem>
              );
            })}
          </StepperNav>
          <StepperPanel>
            <Form {...form}>
              <form
                className="space-y-6"
                onSubmit={handleFormSubmit}
                noValidate
              >
                <p className="text-sm text-stone-500">
                  {TAX_INVOICE_STEP_META[activeStep - 1]?.description}
                </p>

                <StepperContent value={1} className="space-y-8">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-semibold text-stone-900">
                      <Building2 className="size-5 text-[#D49A42]" />
                      Company (seller)
                    </h3>
                    <p className="mt-1 max-w-2xl text-sm text-stone-600">
                      Logo and stamp appear on the printed invoice. Legal name,
                      tax ID, and address must match your Revenue Department
                      registration.
                    </p>
                  </div>

                  <section
                    className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 sm:p-5"
                    aria-labelledby="seller-step-branding-heading"
                  >
                    <h4
                      id="seller-step-branding-heading"
                      className="mb-4 text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Branding
                    </h4>
                    <div className="grid gap-6 sm:grid-cols-2 sm:gap-8">
                      <FormImageInput
                        form={form}
                        name="seller.logoFile"
                        label="Company logo"
                        disabled={uploadingLogo}
                        remoteUrl={sellerLogoUrl?.trim() ? sellerLogoUrl : null}
                        renderRemotePreview={taxInvoiceBrandingRemotePreview}
                        onClearRemote={() =>
                          setValue("seller.logoUrl", "", {
                            shouldDirty: true,
                            shouldValidate: false,
                          })
                        }
                        dropzoneClassName="min-h-[160px] bg-white/90"
                      />
                      <FormImageInput
                        form={form}
                        name="seller.stampFile"
                        label="Company stamp / seal"
                        disabled={uploadingStamp}
                        remoteUrl={
                          sellerStampImageUrl?.trim()
                            ? sellerStampImageUrl
                            : null
                        }
                        renderRemotePreview={taxInvoiceBrandingRemotePreview}
                        onClearRemote={() =>
                          setValue("seller.stampImageUrl", "", {
                            shouldDirty: true,
                            shouldValidate: false,
                          })
                        }
                        dropzoneClassName="min-h-[160px] bg-white/90"
                      />
                    </div>
                  </section>

                  <section
                    className="space-y-4"
                    aria-labelledby="seller-step-registration-heading"
                  >
                    <h4
                      id="seller-step-registration-heading"
                      className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Registration
                    </h4>
                    <div className="grid gap-4 lg:grid-cols-2">
                      <FormTextInput
                        form={form}
                        name="seller.companyName"
                        label="Company name"
                        placeholder="Laconic Property Management Co., Ltd."
                        required
                      />
                      <FormThaiTaxIdInput
                        form={form}
                        name="seller.taxId"
                        label="Company tax ID"
                        // description="13 digits, Thai Revenue Department format."
                        placeholder="0105567015789"
                        required
                      />
                    </div>
                    <FormTextarea
                      form={form}
                      name="seller.address"
                      label="Registered address"
                      placeholder="123 Sukhumvit Road, Khlong Toei, Bangkok 10110"
                      rows={4}
                      required
                    />
                  </section>

                  <section
                    className="space-y-4"
                    aria-labelledby="seller-step-contact-heading"
                  >
                    <h4
                      id="seller-step-contact-heading"
                      className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Contact
                    </h4>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormTextInput
                        form={form}
                        name="seller.phone"
                        label="Phone"
                        placeholder="02-123-4567"
                      />
                      <FormTextInput
                        form={form}
                        name="seller.email"
                        label="Email"
                        type="email"
                        placeholder="billing@laconic.co.th"
                      />
                    </div>
                  </section>

                  <section
                    className="space-y-4"
                    aria-labelledby="seller-step-signatory-heading"
                  >
                    <h4
                      id="seller-step-signatory-heading"
                      className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Authorized signatory
                    </h4>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormTextInput
                        form={form}
                        name="seller.signatoryName"
                        label="Signatory name (Thai)"
                        placeholder="นายสมชาย ใจดี"
                        required
                      />
                      <FormTextInput
                        form={form}
                        name="seller.signatoryNameEn"
                        label="Signatory name (English)"
                        placeholder="Somchai Jaidee"
                      />
                    </div>
                  </section>
                </StepperContent>

                <StepperContent value={2} className="space-y-8">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-semibold text-stone-900">
                      <UserRound className="size-5 text-[#D49A42]" />
                      Customer (buyer)
                    </h3>
                    <p className="mt-1 max-w-2xl text-sm text-stone-600">
                      Legal name, tax ID, and address should match the buyer’s
                      tax invoice / receipt registration. Use the same details
                      as on their company affidavit or ID card.
                    </p>
                  </div>

                  <section
                    className="space-y-4"
                    aria-labelledby="customer-step-identity-heading"
                  >
                    <h4
                      id="customer-step-identity-heading"
                      className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Customer identity
                    </h4>
                    <FormTextInput
                      form={form}
                      name="customer.name"
                      label="Customer / legal name"
                      placeholder="บริษัท ตัวอย่าง จำกัด / Example Customer Co., Ltd."
                      required
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormThaiTaxIdInput
                        form={form}
                        name="customer.taxId"
                        label="Customer tax ID"
                        // description="13 digits, Thai Revenue Department format."
                        placeholder="0105567015789"
                        required
                      />
                      <FormTextInput
                        form={form}
                        name="customer.phone"
                        label="Phone"
                        placeholder="081-234-5678"
                      />
                    </div>
                  </section>

                  <section
                    className="space-y-4"
                    aria-labelledby="customer-step-address-heading"
                  >
                    <h4
                      id="customer-step-address-heading"
                      className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Billing address
                    </h4>
                    <FormTextarea
                      form={form}
                      name="customer.address"
                      label="Address"
                      placeholder="เลขที่ / อาคาร / ถนน / แขวง / เขต / จังหวัด / รหัสไปรษณีย์"
                      rows={4}
                      required
                    />
                  </section>
                </StepperContent>

                <StepperContent value={3} className="space-y-8">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-semibold text-stone-900">
                      <FileText className="size-5 text-[#D49A42]" />
                      Document
                    </h3>
                    <p className="mt-1 max-w-2xl text-sm text-stone-600">
                      Titles, issue date, tax invoice number, and footer. The
                      Lily source for this invoice comes from the link you used
                      to open this page and cannot be changed here.
                    </p>
                  </div>

                  {/* <section
                    className="space-y-4"
                    aria-labelledby="document-step-source-heading"
                  >
                    <h4
                      id="document-step-source-heading"
                      className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Invoice source
                    </h4>
                    {entitySourceSummary ? (
                      <div className="rounded-lg border border-stone-200 bg-stone-50/80 px-4 py-3 text-sm text-stone-800">
                        <span className="font-medium">
                          {entitySourceSummary.label}
                        </span>
                        <span className="mx-2 text-stone-400">·</span>
                        <span className="tabular-nums text-stone-600">
                          ID {entitySourceSummary.id}
                        </span>
                      </div>
                    ) : (
                      <div
                        className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
                        role="status"
                      >
                        <p className="font-medium">No valid Lily source</p>
                        <p className="mt-1 text-amber-900/90">
                          Open this page from a booking or service-offer flow
                          with{" "}
                          <code className="rounded bg-amber-100/80 px-1 font-mono text-xs">
                            ?entityType=…&entityId=…
                          </code>{" "}
                          or legacy{" "}
                          <code className="rounded bg-amber-100/80 px-1 font-mono text-xs">
                            ?bookingId=…
                          </code>
                          .
                        </p>
                      </div>
                    )}
                  </section> */}

                  <section
                    className="space-y-4"
                    aria-labelledby="document-step-titles-heading"
                  >
                    <h4
                      id="document-step-titles-heading"
                      className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Document titles
                    </h4>
                    <p className="text-xs text-stone-500">
                      Set automatically from this flow (
                      {resolvedDocumentKind === "receipt"
                        ? "invoice & receipt"
                        : "tax invoice only"}
                      ).
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormTextInput
                        form={form}
                        name="document.documentTitleTh"
                        label="Document title (Thai)"
                        className="sm:col-span-2 bg-stone-50 text-stone-800"
                        placeholder="ใบกำกับภาษี / Tax invoice"
                        required
                        readOnly
                      />
                      <FormTextInput
                        form={form}
                        name="document.documentTitleEn"
                        label="Document title (English)"
                        className="sm:col-span-2 bg-stone-50 text-stone-800"
                        placeholder="Tax invoice"
                        required
                        readOnly
                      />
                    </div>
                  </section>

                  <section
                    className="space-y-4"
                    aria-labelledby="document-step-date-number-heading"
                  >
                    <h4
                      id="document-step-date-number-heading"
                      className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Issue date & number
                    </h4>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormDmyDateInput
                        form={form}
                        name="document.documentDate"
                        label="Document date"
                        required
                      />
                      <div className="space-y-1 sm:col-span-2">
                        <FormTextInput
                          form={form}
                          name="document.taxInvoiceNumber"
                          label="Tax invoice number"
                          placeholder="YYYYMM-NNN (e.g. 202604-019)"
                          required
                        />
                        <p className="text-xs text-stone-500">
                          Prefilled from document month + booking id; edit if
                          needed.
                        </p>
                      </div>
                    </div>
                  </section>

                  <section
                    className="space-y-4"
                    aria-labelledby="document-step-footer-heading"
                  >
                    <h4
                      id="document-step-footer-heading"
                      className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Footer & references
                    </h4>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormTextInput
                        form={form}
                        name="document.documentLabel"
                        label="Footer document label (optional)"
                        className="sm:col-span-2"
                      />
                      <FormTextInput
                        form={form}
                        name="document.linkedBookingReference"
                        label="Linked booking reference (optional)"
                        className="sm:col-span-2"
                        readOnly
                      />
                      <FormTextInput
                        form={form}
                        name="document.linkedBookingId"
                        label="Linked booking id (optional)"
                        className="sm:col-span-2"
                        readOnly
                      />
                    </div>
                  </section>
                </StepperContent>

                <StepperContent value={4} className="space-y-8">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-semibold text-stone-900">
                      <ListOrdered className="size-5 text-[#D49A42]" />
                      Line items
                    </h3>
                    <p className="mt-1 max-w-2xl text-sm text-stone-600">
                      Each line is quantity × unit price in THB. Add a reference
                      invoice or document id when you need an audit trail (e.g.
                      booking invoice).
                    </p>
                  </div>

                  <section
                    className="space-y-4"
                    aria-labelledby="lines-step-lines-heading"
                  >
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                      <h4
                        id="lines-step-lines-heading"
                        className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                      >
                        Invoice lines
                      </h4>
                      <p className="text-xs text-stone-500 sm:text-right">
                        {fields.length} line{fields.length === 1 ? "" : "s"}
                      </p>
                    </div>
                    <div className="space-y-4">
                      {fields.map((field, i) => (
                        <div
                          key={field.id}
                          className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm ring-1 ring-stone-950/5"
                        >
                          <div className="flex items-center justify-between gap-3 border-b border-stone-100 bg-stone-50/80 px-4 py-3 sm:px-5">
                            <span className="text-sm font-semibold text-stone-900">
                              Line {i + 1}
                            </span>
                            {fields.length > 1 ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="shrink-0 text-rose-600"
                                onClick={() => remove(i)}
                              >
                                Remove
                              </Button>
                            ) : null}
                          </div>
                          <div className="space-y-6 p-4 sm:p-5">
                            <div className="grid gap-4">
                              <FormTextInput
                                form={form}
                                name={`items.${i}.description`}
                                label="Description (Details)"
                                placeholder="e.g. Monthly management fee, cleaning service"
                                required
                              />
                              <div className="grid gap-4 lg:grid-cols-2">
                                <FormTextarea
                                  form={form}
                                  name={`items.${i}.descriptionDetails`}
                                  label="Sub-detail (date & time)"
                                  placeholder="e.g. 15 Jan 2026, 10:00–12:00"
                                  rows={2}
                                />
                                <FormTextarea
                                  form={form}
                                  name={`items.${i}.note`}
                                  label="Note / terms"
                                  placeholder="PO number, scope, or payment terms"
                                  rows={2}
                                />
                              </div>
                              <FormTextInput
                                form={form}
                                name={`items.${i}.referenceInvoice`}
                                label="Reference invoice"
                                placeholder="e.g. INV-2026-001234"
                              />
                            </div>
                            <div className="border-t border-stone-100 pt-5">
                              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-500">
                                Quantity & price
                              </p>
                              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4 md:items-end">
                                <FormMoneyInput
                                  form={form}
                                  name={`items.${i}.quantity`}
                                  label="Quantity"
                                  currencyHint="qty"
                                  allowEmpty={false}
                                  placeholder="1"
                                />
                                <FormSelect
                                  form={form}
                                  name={`items.${i}.unit`}
                                  label="Unit"
                                  options={INVOICE_UNIT_OPTIONS.map((o) => ({
                                    value: o.value,
                                    label: o.label,
                                  }))}
                                  placeholder="Select unit"
                                  required
                                />
                                <FormMoneyInput
                                  form={form}
                                  name={`items.${i}.unitPrice`}
                                  label="Unit price (THB)"
                                  placeholder="0.00"
                                  required
                                  min={0}
                                />
                                <div className="md:pb-0.5">
                                  <p className="text-sm font-medium text-stone-800">
                                    Line amount (THB)
                                  </p>
                                  <p className="mt-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 font-mono text-sm tabular-nums text-stone-900">
                                    {formatThb(
                                      lineAmount(
                                        Number(itemsWatch?.[i]?.quantity) || 0,
                                        Number(itemsWatch?.[i]?.unitPrice) || 0,
                                      ),
                                    )}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-col gap-3 border-t border-stone-100 pt-2 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-stone-500">
                        Add another service or product line when the invoice
                        spans multiple charges.
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        className="shrink-0 sm:w-auto"
                        onClick={() =>
                          append({
                            no: fields.length + 1,
                            description: "",
                            descriptionDetails: "",
                            note: "",
                            referenceInvoice: "",
                            quantity: 1,
                            unit: "Pack",
                            unitPrice: 0,
                            amount: 0,
                          })
                        }
                      >
                        Add line
                      </Button>
                    </div>
                  </section>
                </StepperContent>

                <StepperContent value={5} className="space-y-8">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-semibold text-stone-900">
                      <Calculator className="size-5 text-[#D49A42]" />
                      Totals & VAT
                    </h3>
                    <p className="mt-1 max-w-2xl text-sm text-stone-600">
                      Subtotal, VAT, and grand total follow from your line
                      items. Apply a lump-sum discount before VAT when needed.
                    </p>
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2 lg:items-start lg:gap-8">
                    <section
                      className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm ring-1 ring-stone-950/5"
                      aria-labelledby="summary-step-adjustments-heading"
                    >
                      <h4
                        id="summary-step-adjustments-heading"
                        className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                      >
                        Discount & VAT rate
                      </h4>
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                        <FormMoneyInput
                          form={form}
                          name="discount"
                          label="Total discount"
                          placeholder="0.00"
                          min={0}
                        />
                        <FormSelect
                          form={form}
                          name="vatPercent"
                          label="VAT %"
                          valueType="number"
                          options={[
                            { value: "0", label: "0%" },
                            { value: "7", label: "7% (Thailand standard)" },
                            { value: "10", label: "10%" },
                          ]}
                          placeholder="Select VAT rate"
                        />
                      </div>
                    </section>

                    <section
                      className="space-y-4 rounded-xl border border-stone-200 bg-stone-50 p-5 shadow-sm ring-1 ring-stone-950/5 lg:sticky lg:top-4"
                      aria-labelledby="summary-step-totals-heading"
                    >
                      <h4
                        id="summary-step-totals-heading"
                        className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                      >
                        Calculated totals (THB)
                      </h4>
                      <div className="space-y-2.5 rounded-lg border border-stone-200/80 bg-white p-4 text-sm shadow-sm">
                        <div className="flex justify-between gap-4">
                          <span className="text-stone-600">Subtotal</span>
                          <span className="font-mono font-medium tabular-nums text-stone-900">
                            {formatThb(Number(subtotalW) || 0)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-stone-600">Before VAT</span>
                          <span className="font-mono font-medium tabular-nums text-stone-900">
                            {formatThb(Number(beforeVatW) || 0)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-stone-600">
                            VAT ({Number(vatWatch) || 0}%)
                          </span>
                          <span className="font-mono font-medium tabular-nums text-stone-900">
                            {formatThb(Number(vatAmountW) || 0)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4 border-t border-stone-200 pt-3 text-base font-semibold text-stone-900">
                          <span>Grand total</span>
                          <span className="font-mono tabular-nums">
                            {formatThb(Number(grandTotalW) || 0)}
                          </span>
                        </div>
                      </div>
                    </section>
                  </div>
                </StepperContent>

                <StepperContent value={6} className="space-y-8">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-semibold text-stone-900">
                      <PenLine className="size-5 text-[#D49A42]" />
                      Remarks & signatures
                    </h3>
                    <p className="mt-1 max-w-2xl text-sm text-stone-600">
                      Withholding tax, payment, and bank details, signature
                      dates, and template revision are required before you can
                      review and issue.
                    </p>
                  </div>

                  <section
                    className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm ring-1 ring-stone-950/5"
                    aria-labelledby="remarks-step-notes-heading"
                  >
                    <h4
                      id="remarks-step-notes-heading"
                      className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Notes & payment
                    </h4>
                    <div className="grid gap-4 lg:grid-cols-2">
                      <FormTextarea
                        form={form}
                        name="remarks.withholdingTaxNoteTh"
                        label="Withholding tax note (Thai)"
                        placeholder="e.g. หักภาษี ณ ที่จ่าย 3% ตามมาตรา …"
                        rows={3}
                        required
                      />
                      <FormTextarea
                        form={form}
                        name="remarks.withholdingTaxNoteEn"
                        label="Withholding tax note (English)"
                        placeholder="e.g. Withholding tax 3% per Section …"
                        rows={3}
                        required
                      />
                      <FormTextarea
                        form={form}
                        name="remarks.paymentInstructionTh"
                        label="Payment instruction (Thai)"
                        wrapperClassName="lg:col-span-2"
                        placeholder="e.g. ชำระภายใน 15 วันนับจากวันที่ใบกำกับภาษี"
                        rows={2}
                        required
                      />
                      <FormTextarea
                        form={form}
                        name="remarks.bankAccountDetails"
                        label="Bank account details"
                        wrapperClassName="lg:col-span-2"
                        placeholder="Bank name, branch, account name, account no., SWIFT (if any)"
                        rows={3}
                        required
                      />
                    </div>
                  </section>

                  <section
                    className="space-y-4"
                    aria-labelledby="remarks-step-signatures-heading"
                  >
                    <h4
                      id="remarks-step-signatures-heading"
                      className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Signature lines
                    </h4>
                    <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-4 shadow-sm ring-1 ring-stone-950/5 sm:p-5">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormDmyDateInput
                          form={form}
                          name="signatures.customerDate"
                          label="Customer date"
                          placeholder="DD/MM/YYYY"
                          required
                        />
                        {resolvedDocumentKind === "receipt" ? (
                          <FormDmyDateInput
                            form={form}
                            name="signatures.receivedByDate"
                            label="Received by date"
                            placeholder="DD/MM/YYYY"
                            required
                          />
                        ) : null}
                        <FormDmyDateInput
                          form={form}
                          name="signatures.accountantDate"
                          label="Accountant date"
                          placeholder="DD/MM/YYYY"
                          required
                        />
                        <FormDmyDateInput
                          form={form}
                          name="signatures.approvedByDate"
                          label="Approved by date"
                          placeholder="DD/MM/YYYY"
                          required
                        />
                      </div>
                    </div>
                  </section>

                  <section
                    className="space-y-4"
                    aria-labelledby="remarks-step-template-heading"
                  >
                    <h4
                      id="remarks-step-template-heading"
                      className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Template
                    </h4>
                    <div className="max-w-md rounded-xl border border-stone-200 bg-white p-5 shadow-sm ring-1 ring-stone-950/5">
                      <FormTextInput
                        form={form}
                        name="templateRevision"
                        label="Template revision"
                        placeholder="e.g. 22-12-17"
                        required
                      />
                    </div>
                  </section>
                </StepperContent>

                <div className="flex flex-col-reverse gap-2 border-t border-stone-100 pt-6 sm:flex-row sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeStep > 1 ? (
                      <Button type="button" variant="outline" onClick={goBack}>
                        Back
                      </Button>
                    ) : (
                      <Button type="button" variant="ghost" asChild>
                        <Link to="/billing">Cancel</Link>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={savingDraft}
                      onClick={() => void onSaveDraft()}
                    >
                      {savingDraft
                        ? "Saving…"
                        : savedDraftId
                          ? "Update draft"
                          : "Save draft"}
                    </Button>
                    {savedDraftId ? (
                      <span className="text-xs text-stone-500">
                        Lily draft{" "}
                        <span className="font-mono text-stone-700">
                          #{savedDraftId}
                        </span>
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    {activeStep < STEPS ? (
                      <Button
                        type="button"
                        disabled={savingDraft}
                        onClick={() => void goNext()}
                      >
                        {savingDraft ? "Saving…" : "Next"}
                      </Button>
                    ) : (
                      <Button
                        type="submit"
                        disabled={submitDisabled}
                        className="bg-[#D49A42] text-white hover:bg-[#b8822f]"
                      >
                        {formState.isSubmitting
                          ? "Saving draft…"
                          : "Review & issue"}
                      </Button>
                    )}
                  </div>
                </div>
              </form>
            </Form>
          </StepperPanel>
        </Stepper>
      </div>

      <Dialog
        open={previewOpen}
        onOpenChange={(open) => {
          if (!open) {
            closePreview();
          }
        }}
      >
        <DialogContent className="flex max-h-[min(92vh,900px)] w-full max-w-[min(960px,calc(100vw-1.5rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(960px,calc(100vw-2rem))]">
          <DialogHeader className="shrink-0 space-y-1 border-b border-stone-200 px-4 py-3 text-left sm:px-6">
            <DialogTitle>Review tax invoice</DialogTitle>
            <DialogDescription>
              {savedDraftId != null ? (
                <span className="font-mono text-stone-800">
                  draft #{savedDraftId}
                </span>
              ) : null}
              {savedDraftId != null ? " · " : null}
              Check the layout below, then confirm to issue the tax invoice.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto bg-stone-100 px-3 py-4 sm:px-6">
            {previewValues ? (
              <InvoicePreview
                data={previewValues}
                className="shadow-lg"
                minLineRows={2}
              />
            ) : null}
          </div>
          <DialogFooter className="shrink-0 gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 sm:px-6">
            <Button
              type="button"
              variant="outline"
              disabled={issuing}
              onClick={closePreview}
            >
              Back to edit
            </Button>
            <Button
              type="button"
              className="bg-[#D49A42] text-white hover:bg-[#b8822f]"
              disabled={issuing || !previewValues}
              onClick={() => void onConfirmIssue()}
            >
              {issuing ? "Issuing…" : "Confirm & issue invoice"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
