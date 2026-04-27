import { useCallback, useEffect, useMemo, useState } from "react";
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
  FormMoneyInput,
  FormTextInput,
  FormTextarea,
  FormThaiTaxIdInput,
  FormSelect,
  showToast,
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
import { Building2, Check, FileText, UserRound, X } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { InvoicePreview } from "@/features/billing/component/Invoice";
import { getTaxInvoiceFormDefaults } from "./tax-invoice-form.defaults";
import { INVOICE_UNIT_OPTIONS, taxInvoiceFormSchema, type TaxInvoiceFormValues } from "./tax-invoice-form.schema";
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
import { computeTaxInvoiceTotals, lineAmount, roundMoney } from "./tax-invoice-form.totals";
import {
  parseTaxInvoiceSourceFromSearchParams,
  TAX_INVOICE_ENTITY_FORM_OPTIONS,
  TAX_INVOICE_ENTITY_TYPE_LABEL,
} from "./tax-invoice-entity";

const STEPS = 6;

function formatThb(n: number): string {
  return new Intl.NumberFormat("en-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function TaxInvoiceFormPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeStep, setActiveStep] = useState(1);
  const [prefillPayload, setPrefillPayload] = useState<TaxInvoicePrefillPayload | null>(null);
  const [savedDraftId, setSavedDraftId] = useState<number | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewValues, setPreviewValues] = useState<TaxInvoiceFormValues | null>(null);
  /** Draft id returned from the save that immediately preceded opening the preview (used for submit). */
  const [issueDraftId, setIssueDraftId] = useState<number | null>(null);
  const [issuing, setIssuing] = useState(false);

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
  }, [prefillPayload?.existingTaxInvoiceDraftId, searchParams, setSearchParams]);

  const resolvedSource = useMemo(
    () => parseTaxInvoiceSourceFromSearchParams(searchParams),
    [searchParams],
  );

  useEffect(() => {
    if (resolvedSource?.entityType !== "CUSTOMER_BOOKING") {
      setPrefillPayload(null);
      return;
    }
    const bookingId = resolvedSource.entityId;
    const bookingReference = searchParams.get("bookingReference")?.trim() ?? undefined;
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchTaxInvoicePrefill({ bookingId, bookingReference });
        if (!cancelled) setPrefillPayload(data);
      } catch (e) {
        if (!cancelled) {
          setPrefillPayload(null);
          showToast.error({
            title: "Prefill failed",
            description: e instanceof Error ? e.message : "Could not load booking from Lily.",
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [resolvedSource, searchParams]);

  const entityContextKey = useMemo(
    () =>
      resolvedSource
        ? `${resolvedSource.entityType}:${resolvedSource.entityId}|${searchParams.get("bookingReference")?.trim() ?? ""}`
        : `manual|${searchParams.get("bookingReference")?.trim() ?? ""}`,
    [resolvedSource, searchParams],
  );

  const defaultValues = useMemo(() => {
    const base = getTaxInvoiceFormDefaults({
      linkedBookingReference: searchParams.get("bookingReference"),
      linkedBookingId:
        resolvedSource?.entityType === "CUSTOMER_BOOKING"
          ? String(resolvedSource.entityId)
          : searchParams.get("bookingId"),
      entityType: resolvedSource?.entityType ?? "CUSTOMER_BOOKING",
      entityId: resolvedSource?.entityId,
    });
    return prefillPayload ? mergeTaxInvoicePrefill(base, prefillPayload) : base;
  }, [entityContextKey, prefillPayload, resolvedSource, searchParams]);

  const form = useForm<TaxInvoiceFormValues>({
    defaultValues,
    resolver: zodResolver(
      taxInvoiceFormSchema,
    ) as unknown as Resolver<TaxInvoiceFormValues>,
    mode: "onBlur",
  });

  const { control, setValue, getValues, handleSubmit, reset, trigger, formState } = form;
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
  const itemsWatch = useWatch({ control, name: "items" });
  const discountWatch = useWatch({ control, name: "discount" });
  const vatWatch = useWatch({ control, name: "vatPercent" });
  const subtotalW = useWatch({ control, name: "subtotal" });
  const beforeVatW = useWatch({ control, name: "beforeVat" });
  const vatAmountW = useWatch({ control, name: "vatAmount" });
  const grandTotalW = useWatch({ control, name: "grandTotal" });

  useEffect(() => {
    reset(defaultValues, { keepDirtyValues: false, keepErrors: false });
  }, [defaultValues, reset]);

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
        setValue("document.linkedBookingReference", "", { shouldValidate: false, shouldDirty: true });
        setValue("document.linkedBookingId", "", { shouldValidate: false, shouldDirty: true });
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
        setValue(`items.${i}.amount`, amount, { shouldDirty: true, shouldValidate: false });
      }
      if (getValues(`items.${i}.no`) !== no) {
        setValue(`items.${i}.no`, no, { shouldDirty: true, shouldValidate: false });
      }
    });

    const rowsForTotal = (itemsWatch as TaxInvoiceFormValues["items"]).map((row, i) => ({
      ...row,
      no: i + 1,
      quantity: Number(row?.quantity) || 0,
      unitPrice: Number(row?.unitPrice) || 0,
      amount: lineAmount(Number(row?.quantity) || 0, Number(row?.unitPrice) || 0),
    }));
    const totals = computeTaxInvoiceTotals({
      items: rowsForTotal,
      discount,
      vatPercent: safeVat,
    });
    (["subtotal", "beforeVat", "vatAmount", "grandTotal"] as const).forEach((k) => {
      if (getValues(k) !== totals[k]) {
        setValue(k, totals[k], { shouldValidate: false, shouldDirty: true });
      }
    });
  }, [discountWatch, getValues, itemsWatch, setValue, vatWatch]);

  const goBack = useCallback(() => {
    if (activeStep <= 1) {
      return;
    }
    setActiveStep((s) => s - 1);
  }, [activeStep]);

  const goNext = useCallback(async () => {
    const paths = TAX_INVOICE_STEP_FIELD_PATHS[activeStep - 1];
    if (paths) {
      const ok = await trigger(paths, { shouldFocus: true });
      if (!ok) {
        return;
      }
    }
    setActiveStep((s) => Math.min(STEPS, s + 1));
  }, [activeStep, trigger]);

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
        if (typeof conflict.existingTaxInvoiceId === "number" && conflict.existingTaxInvoiceId > 0) {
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
        description: "Fix validation errors on earlier steps, then return here.",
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
      if (typeof conflict.existingTaxInvoiceId === "number" && conflict.existingTaxInvoiceId > 0) {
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
      showToast.success({
        title: wasUpdate ? "Draft updated" : "Draft saved",
        description: `Lily tax invoice id ${data.id}. This page link now includes draftId for later edits.`,
      });
    } catch (e) {
      const conflict = e as Error & { existingTaxInvoiceId?: number };
      if (typeof conflict.existingTaxInvoiceId === "number" && conflict.existingTaxInvoiceId > 0) {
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
          description: `${conflict.message} Draft id ${conflict.existingTaxInvoiceId} is now selected — press “Update draft” to save.`,
        });
      } else {
        showToast.error({
          title: "Could not save draft",
          description: e instanceof Error ? e.message : "Unknown error",
        });
      }
    } finally {
      setSavingDraft(false);
    }
  }, [getValues, savedDraftId, setSearchParams]);

  const submitDisabled = formState.isSubmitting || savingDraft || issuing;

  const closePreview = useCallback(() => {
    setPreviewOpen(false);
    setPreviewValues(null);
    setIssueDraftId(null);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          breadcrumbs={[
            { label: "Billing & Payment" },
            { label: "Create tax invoice" },
          ]}
          title="Original tax invoice / receipt"
          description="Thai B2B/B2C template: seller, customer, line items, VAT, remarks, and signature blocks. Save anytime as a Lily draft (no need to finish every step)."
        />
        <Button variant="outline" asChild className="shrink-0">
          <Link to="/billing">Back to invoices</Link>
        </Button>
      </div>

      {resolvedSource ? (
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
              — fill seller, customer, and line items manually (no booking prefill).
            </span>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-stone-200 bg-stone-50/90 px-4 py-3 text-sm text-stone-700">
          Choose the <strong className="font-medium">entity type</strong> and{" "}
          <strong className="font-medium">entity id</strong> in the Document step, or open this page with{" "}
          <code className="rounded bg-white px-1 py-0.5 font-mono text-xs">
            ?entityType=SERVICE_OFFER&amp;entityId=…
          </code>{" "}
          or legacy{" "}
          <code className="rounded bg-white px-1 py-0.5 font-mono text-xs">?bookingId=…</code> for a customer
          booking.
        </div>
      )}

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
                            isActive && "ring-amber-400/80 ring-offset-2 ring-offset-white",
                          )}
                          aria-hidden
                        >
                          <X className="size-3.5" strokeWidth={2.5} aria-hidden />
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
                        hasErr || stepsWithErrors.has(n + 1) ? "bg-rose-200" : "bg-stone-200",
                      )}
                    />
                  ) : null}
                </StepperItem>
              );
            })}
          </StepperNav>
          <StepperPanel>
            <Form {...form}>
              <form className="space-y-6" onSubmit={onSubmitForPreview} noValidate>
                <p className="text-sm text-stone-500">
                  {TAX_INVOICE_STEP_META[activeStep - 1]?.description}
                </p>

                <StepperContent value={1} className="space-y-4">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                    <Building2 className="size-4 text-[#D49A42]" />
                    Company (seller)
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormTextInput
                      form={form}
                      name="seller.logoUrl"
                      label="Company logo URL"
                      placeholder="https://"
                      className="sm:col-span-2"
                    />
                    <FormTextInput
                      form={form}
                      name="seller.companyName"
                      label="Company name"
                      required
                    />
                    <FormThaiTaxIdInput
                      form={form}
                      name="seller.taxId"
                      label="Company tax ID"
                      description="13 digits, Thai Revenue Department format."
                      required
                    />
                    <FormTextarea
                      form={form}
                      name="seller.address"
                      label="Registered address"
                      className="sm:col-span-2"
                      rows={3}
                      required
                    />
                    <FormTextInput form={form} name="seller.phone" label="Phone" />
                    <FormTextInput form={form} name="seller.email" label="Email" type="email" />
                    <FormTextInput
                      form={form}
                      name="seller.stampImageUrl"
                      label="Company stamp / seal (image URL)"
                      className="sm:col-span-2"
                    />
                    <FormTextInput
                      form={form}
                      name="seller.signatoryName"
                      label="Signatory name (Thai)"
                      required
                    />
                    <FormTextInput
                      form={form}
                      name="seller.signatoryNameEn"
                      label="Signatory name (English)"
                    />
                  </div>
                </StepperContent>

                <StepperContent value={2} className="space-y-4">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                    <UserRound className="size-4 text-[#D49A42]" />
                    Customer (buyer)
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormTextInput
                      form={form}
                      name="customer.name"
                      label="Customer / legal name"
                      className="sm:col-span-2"
                      required
                    />
                    <FormThaiTaxIdInput form={form} name="customer.taxId" label="Customer tax ID" required />
                    <FormTextInput form={form} name="customer.phone" label="Phone" />
                    <FormTextarea
                      form={form}
                      name="customer.address"
                      label="Address"
                      className="sm:col-span-2"
                      rows={3}
                      required
                    />
                  </div>
                </StepperContent>

                <StepperContent value={3} className="space-y-4">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                    <FileText className="size-4 text-[#D49A42]" />
                    Document
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormSelect
                      form={form}
                      name="entityType"
                      label="Entity type (Lily)"
                      options={[...TAX_INVOICE_ENTITY_FORM_OPTIONS]}
                      required
                    />
                    <FormTextInput
                      form={form}
                      name="entityId"
                      label="Entity id"
                      inputMode="numeric"
                      placeholder="e.g. booking id or service-offer id"
                      required
                    />
                    <p className="text-xs text-stone-500 sm:col-span-2">
                      <strong>CUSTOMER_BOOKING</strong> uses the customer-booking row id (legacy URLs{" "}
                      <code className="font-mono">?bookingId=</code> map here). <strong>SERVICE_OFFER</strong> uses
                      the service-offer id. These are stored on the tax invoice and must match the Lily record you are
                      billing.
                    </p>
                    <FormTextInput
                      form={form}
                      name="document.documentTitleTh"
                      label="Document title (Thai)"
                      className="sm:col-span-2"
                      required
                    />
                    <FormTextInput
                      form={form}
                      name="document.documentTitleEn"
                      label="Document title (English)"
                      className="sm:col-span-2"
                      required
                    />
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
                        required
                      />
                      <p className="text-xs text-stone-500">
                        Format YYYYMM-NNN (e.g. 202604-019). Prefilled from document month + booking id; edit if needed.
                      </p>
                    </div>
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
                </StepperContent>

                <StepperContent value={4} className="space-y-4">
                  <h3 className="text-sm font-semibold text-stone-900">Line items</h3>
                  <p className="text-xs text-stone-500">
                    Amounts update from quantity × unit price. Add reference invoice for audit (e.g. booking
                    invoice).
                  </p>
                  <div className="space-y-4">
                    {fields.map((field, i) => (
                      <div
                        key={field.id}
                        className="rounded-lg border border-stone-200 bg-stone-50/50 p-4"
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <span className="text-sm font-medium text-stone-800">Line {i + 1}</span>
                          {fields.length > 1 ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-rose-600"
                              onClick={() => remove(i)}
                            >
                              Remove
                            </Button>
                          ) : null}
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <FormTextInput
                            form={form}
                            name={`items.${i}.description`}
                            label="Description (Details)"
                            className="sm:col-span-2"
                            required
                          />
                          <FormTextarea
                            form={form}
                            name={`items.${i}.descriptionDetails`}
                            label="Sub-detail (date & time)"
                            className="sm:col-span-2"
                            rows={2}
                          />
                          <FormTextarea
                            form={form}
                            name={`items.${i}.note`}
                            label="Note / terms"
                            className="sm:col-span-2"
                            rows={2}
                          />
                          <FormTextInput
                            form={form}
                            name={`items.${i}.referenceInvoice`}
                            label="Reference invoice"
                            className="sm:col-span-2"
                          />
                          <FormMoneyInput
                            form={form}
                            name={`items.${i}.quantity`}
                            label="Quantity"
                            currencyHint="qty"
                            allowEmpty={false}
                          />
                          <FormSelect
                            form={form}
                            name={`items.${i}.unit`}
                            label="Unit"
                            options={INVOICE_UNIT_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                            placeholder="Select unit"
                            required
                          />
                          <FormMoneyInput
                            form={form}
                            name={`items.${i}.unitPrice`}
                            label="Unit price"
                            required
                            min={0}
                          />
                          <div>
                            <p className="text-sm font-medium text-stone-800">Amount (THB)</p>
                            <p className="mt-2 rounded-md border border-stone-200 bg-white px-3 py-2 font-mono text-sm text-stone-900">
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
                    ))}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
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
                </StepperContent>

                <StepperContent value={5} className="space-y-4">
                  <h3 className="text-sm font-semibold text-stone-900">Summary</h3>
                  <p className="text-xs text-stone-500">Sub-total, VAT, and grand total are calculated from line items and discount.</p>
                  <div className="grid gap-4 sm:max-w-md">
                    <FormMoneyInput form={form} name="discount" label="Total discount" min={0} />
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
                      placeholder="VAT %"
                    />
                    <div className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-4 text-sm">
                      <div className="flex justify-between">
                        <span className="text-stone-600">Subtotal (THB)</span>
                        <span className="font-mono font-medium">
                          {formatThb(Number(subtotalW) || 0)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone-600">Before VAT (THB)</span>
                        <span className="font-mono font-medium">
                          {formatThb(Number(beforeVatW) || 0)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone-600">VAT (THB)</span>
                        <span className="font-mono font-medium">
                          {formatThb(Number(vatAmountW) || 0)}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-semibold text-stone-900">
                        <span>Grand total (THB)</span>
                        <span className="font-mono">{formatThb(Number(grandTotalW) || 0)}</span>
                      </div>
                    </div>
                  </div>
                </StepperContent>

                <StepperContent value={6} className="space-y-4">
                  <h3 className="text-sm font-semibold text-stone-900">Remarks & signature block</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormTextarea
                      form={form}
                      name="remarks.withholdingTaxNoteTh"
                      label="Withholding tax note (Thai)"
                      className="sm:col-span-2"
                      rows={2}
                    />
                    <FormTextarea
                      form={form}
                      name="remarks.withholdingTaxNoteEn"
                      label="Withholding tax note (English)"
                      className="sm:col-span-2"
                      rows={2}
                    />
                    <FormTextarea
                      form={form}
                      name="remarks.paymentInstructionTh"
                      label="Payment instruction (Thai)"
                      className="sm:col-span-2"
                      rows={2}
                    />
                    <FormTextarea
                      form={form}
                      name="remarks.bankAccountDetails"
                      label="Bank account details"
                      className="sm:col-span-2"
                      rows={2}
                    />
                    <FormTextInput
                      form={form}
                      name="signatures.customerDate"
                      label="Customer date / name line"
                    />
                    <FormTextInput
                      form={form}
                      name="signatures.receivedByDate"
                      label="Received by date / name"
                    />
                    <FormTextInput
                      form={form}
                      name="signatures.accountantDate"
                      label="Accountant date / name"
                    />
                    <FormTextInput
                      form={form}
                      name="signatures.approvedByDate"
                      label="Approved by date / name"
                    />
                    <FormTextInput
                      form={form}
                      name="signatures.approvedBySignatureUrl"
                      label="Approved by signature (image URL)"
                      className="sm:col-span-2"
                    />
                    <FormTextInput
                      form={form}
                      name="templateRevision"
                      label="Template revision (e.g. 22-12-17)"
                    />
                  </div>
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
                      {savingDraft ? "Saving…" : savedDraftId ? "Update draft" : "Save draft"}
                    </Button>
                    {savedDraftId ? (
                      <span className="text-xs text-stone-500">
                        Lily draft <span className="font-mono text-stone-700">#{savedDraftId}</span>
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    {activeStep < STEPS ? (
                      <Button type="button" onClick={() => void goNext()}>
                        Next
                      </Button>
                    ) : (
                      <Button
                        type="submit"
                        disabled={submitDisabled}
                        className="bg-[#D49A42] text-white hover:bg-[#b8822f]"
                      >
                        {formState.isSubmitting ? "Saving draft…" : "Review & issue"}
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
                <span className="font-mono text-stone-800">Lily draft #{savedDraftId}</span>
              ) : null}
              {savedDraftId != null ? " · " : null}
              Check the layout below, then confirm to issue the tax invoice.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto bg-stone-100 px-3 py-4 sm:px-6">
            {previewValues ? (
              <InvoicePreview data={previewValues} className="shadow-lg" minLineRows={2} />
            ) : null}
          </div>
          <DialogFooter className="shrink-0 gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 sm:px-6">
            <Button type="button" variant="outline" disabled={issuing} onClick={closePreview}>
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
