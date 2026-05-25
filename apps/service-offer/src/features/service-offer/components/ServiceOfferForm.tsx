import { useEffect, useState } from "react";
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormTextarea,
  FormTextInput,
  FormSelect,
  FormMoneyInput,
  Input,
  useForm,
  useFieldArray,
  zodResolver,
  showToast,
} from "@repo/ui";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { isAllowedAgreementMime } from "@service-offer/shared/lib/svo-file-encode";
import { downloadSvoPersistedFile } from "@service-offer/shared/lib/svo-download-file";
import {
  useSvoCreateServiceOffer,
  useSvoUpdateServiceOffer,
} from "@service-offer/shared/queries/svo-service-offer.query";
import { svoImportExtract, type LilySvoImportExtraction } from "@service-offer/shared/api/svo-lily-api";
import type {
  SvoBillingCycle,
  SvoChargePaymentTiming,
  SvoChargeType,
  SvoPricingType,
  SvoServiceOffer,
} from "@service-offer/shared/types/svo-api.types";
import {
  parseImportedChargeType,
  parseImportedPaymentTiming,
  parseImportedPricingType,
} from "@service-offer/features/service-offer/lib/svo-charge-labels";
import { ServiceChargesSection } from "@service-offer/features/service-offer/components/ServiceChargesSection";
import {
  svoServiceOfferFormSchema,
  type SvoServiceOfferFormValues,
} from "@service-offer/features/service-offer/schemas/service-offer-form.schema";
import type { SvoFormScalarPayload } from "@service-offer/shared/services/svo-service-offer-payload";
import { FileUp, Plus, Trash2, X } from "lucide-react";

const BILLING_OPTIONS = [
  { value: "ONE_TIME", label: "One-time" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "SEMI_ANNUALLY", label: "Semi annually" },
  { value: "ANNUAL", label: "Annually" },
  { value: "CUSTOM", label: "Custom" },
] as const;

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "ACTIVE" },
  { value: "INACTIVE", label: "INACTIVE" },
] as const;

const FILE_ACCEPT =
  ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const BILLING_SET: ReadonlySet<string> = new Set([
  "ONE_TIME",
  "MONTHLY",
  "QUARTERLY",
  "SEMI_ANNUALLY",
  "ANNUAL",
  "CUSTOM",
]);

function mergeImportIntoForm(
  form: UseFormReturn<SvoServiceOfferFormValues>,
  data: LilySvoImportExtraction,
): number {
  let n = 0;
  const t = (s: string | null | undefined) => (typeof s === "string" ? s.trim() : "");
  if (t(data.serviceName)) {
    form.setValue("serviceName", data.serviceName!.trim(), { shouldValidate: true });
    n++;
  }
  if (t(data.serviceCode)) {
    form.setValue("serviceCode", data.serviceCode!.trim(), { shouldValidate: true });
    n++;
  }
  if (data.standardPriceThb != null) {
    const raw = data.standardPriceThb;
    const p = typeof raw === "number" ? raw : Number(String(raw).replace(/,/g, ""));
    if (Number.isFinite(p) && p > 0) {
      form.setValue("standardPriceThb", p, { shouldValidate: true });
      n++;
    }
  }
  if (data.billingCycle != null && BILLING_SET.has(data.billingCycle)) {
    form.setValue("billingCycle", data.billingCycle as SvoBillingCycle, { shouldValidate: true });
    n++;
  }
  if (t(data.description)) {
    form.setValue("description", data.description!.trim(), { shouldValidate: true });
    n++;
  }
  if (t(data.minimumContractPeriod)) {
    form.setValue("minimumContractPeriod", data.minimumContractPeriod!.trim(), { shouldValidate: true });
    n++;
  }
  if (t(data.internalNotes)) {
    form.setValue("internalNotes", data.internalNotes!.trim(), { shouldValidate: true });
    n++;
  }

  const importedCharges = data.charges?.filter((c) => t(c.chargeName)) ?? [];
  if (importedCharges.length > 0) {
    const existing = form.getValues("charges");
    const mapped = importedCharges
      .map((c) => {
        const chargeType = parseImportedChargeType(c.chargeType) ?? ("SERVICE_FEE" as SvoChargeType);
        const pricingType = parseImportedPricingType(c.pricingType) ?? ("FIXED" as SvoPricingType);
        const rawAmt = c.amount;
        const amount =
          typeof rawAmt === "number"
            ? rawAmt
            : Number(String(rawAmt ?? "").replace(/,/g, ""));
        if (!Number.isFinite(amount) || amount < 0) return null;
        const paymentTiming =
          parseImportedPaymentTiming(c.paymentTiming) ??
          defaultImportedPaymentTiming(pricingType, chargeType);
        return {
          chargeName: c.chargeName!.trim(),
          chargeType,
          amount,
          pricingType,
          paymentTiming,
          paymentTimingNote: (c.paymentTimingNote ?? "").trim(),
          isTaxable: c.taxable !== false,
          isOptional: c.optional === true,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row != null);

    if (mapped.length > 0) {
      if ((existing?.length ?? 0) === 0) {
        form.setValue("charges", mapped, { shouldValidate: true });
        n += mapped.length;
      } else {
        showToast.info({
          title: "Imported charges need review",
          description: "Charge rows were found in the document but your form already has charges. Add or adjust rows manually.",
        });
      }
    }
  }

  return n;
}

function defaultImportedPaymentTiming(
  pricingType: SvoPricingType,
  chargeType: SvoChargeType,
): SvoChargePaymentTiming {
  if (pricingType === "PER_USAGE" || chargeType === "UTILITY") return "END_OF_MONTH";
  if (chargeType === "DEPOSIT") return "UPFRONT";
  if (chargeType === "RENT") return "START_OF_MONTH";
  return "ON_INVOICE";
}

function formDefaultsFromService(s: SvoServiceOffer): SvoServiceOfferFormValues {
  return {
    serviceName: s.serviceName,
    serviceCode: s.serviceCode,
    standardPriceThb: s.standardPriceThb,
    billingCycle: s.billingCycle,
    paymentStructure: s.paymentStructure,
    customSplitNotes: s.customSplitNotes ?? "",
    unitOfMeasurement: s.unitOfMeasurement,
    description: s.description,
    minimumContractPeriod: s.minimumContractPeriod ?? "",
    internalNotes: s.internalNotes ?? "",
    status: s.status,
    defaultPaymentTerms:
      s.billingCycle === "CUSTOM" && (s.defaultPaymentTerms?.length ?? 0) > 0
        ? s.defaultPaymentTerms!.map((t) => ({
            deliverables: t.deliverables,
            paymentPercent: t.paymentPercent,
          }))
        : [],
    charges: (s.charges ?? []).map((c) => ({
      chargeName: c.chargeName,
      chargeType: c.chargeType,
      amount: c.amount,
      pricingType: c.pricingType,
      paymentTiming: c.paymentTiming ?? "ON_INVOICE",
      paymentTimingNote: c.paymentTimingNote ?? "",
      isTaxable: c.taxable,
      isOptional: c.optional,
    })),
  };
}

const emptyDefaults: SvoServiceOfferFormValues = {
  serviceName: "",
  serviceCode: "",
  standardPriceThb: 0,
  billingCycle: "MONTHLY",
  paymentStructure: "FULL",
  customSplitNotes: "",
  unitOfMeasurement: "Per service",
  description: "",
  minimumContractPeriod: "",
  internalNotes: "",
  status: "ACTIVE",
  defaultPaymentTerms: [],
  charges: [],
};

export function ServiceOfferForm({
  mode,
  service,
  onCancel,
  onSuccess,
}: {
  mode: "create" | "edit";
  service: SvoServiceOffer | null;
  onCancel: () => void;
  onSuccess: () => void;
}) {
  const createMut = useSvoCreateServiceOffer();
  const updateMut = useSvoUpdateServiceOffer();

  const form = useForm<SvoServiceOfferFormValues>({
    resolver: zodResolver(svoServiceOfferFormSchema),
    defaultValues: emptyDefaults,
  });

  const [linkedCreate, setLinkedCreate] = useState<File[]>([]);
  const [replaceAgreement, setReplaceAgreement] = useState<File | null>(null);
  const [newLinked, setNewLinked] = useState<File[]>([]);
  const [keepLinkedIds, setKeepLinkedIds] = useState<string[]>([]);
  const [fileHint, setFileHint] = useState<string | null>(null);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importDragging, setImportDragging] = useState(false);
  const [importBusy, setImportBusy] = useState(false);
  const [importErr, setImportErr] = useState<string | null>(null);

  const pending = createMut.isPending || updateMut.isPending || importBusy;

  const paymentStructure = useWatch({
    control: form.control,
    name: "paymentStructure",
  });

  const billingCycle = useWatch({
    control: form.control,
    name: "billingCycle",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "defaultPaymentTerms",
  });

  const {
    fields: chargeFields,
    append: appendCharge,
    remove: removeCharge,
  } = useFieldArray({
    control: form.control,
    name: "charges",
  });

  const termsWatch = useWatch({ control: form.control, name: "defaultPaymentTerms" });
  const paymentSum =
    termsWatch?.reduce((s, r) => s + (Number(r?.paymentPercent) || 0), 0) ?? 0;

  useEffect(() => {
    document.querySelector("main")?.scrollTo({ top: 0, behavior: "auto" });
  }, [mode, service?.id]);

  useEffect(() => {
    setFileHint(null);
    if (mode === "edit" && service) {
      form.reset(formDefaultsFromService(service));
      setKeepLinkedIds((service.linkedDocuments ?? []).map((d) => d.id));
      setReplaceAgreement(null);
      setNewLinked([]);
      setLinkedCreate([]);
    } else if (mode === "create") {
      form.reset(emptyDefaults);
      setLinkedCreate([]);
      setReplaceAgreement(null);
      setNewLinked([]);
      setKeepLinkedIds([]);
    }
    setImportFile(null);
    setImportErr(null);
    setImportDragging(false);
  }, [mode, service, form]);

  useEffect(() => {
    if (billingCycle !== "CUSTOM") {
      form.setValue("defaultPaymentTerms", [], { shouldValidate: false });
      return;
    }
    const rows = form.getValues("defaultPaymentTerms");
    if (rows.length === 0) {
      form.setValue("defaultPaymentTerms", [{ deliverables: "", paymentPercent: 100 }], {
        shouldValidate: false,
      });
    }
  }, [billingCycle, form]);

  const handleLinkedPick = (e: React.ChangeEvent<HTMLInputElement>, forCreate: boolean) => {
    const list = e.target.files;
    if (!list?.length) return;
    const next: File[] = [];
    const skipped: string[] = [];
    for (let i = 0; i < list.length; i++) {
      const f = list[i]!;
      if (!isAllowedAgreementMime(f.type, f.name)) {
        skipped.push(f.name);
        continue;
      }
      next.push(f);
    }
    if (skipped.length > 0) {
      setFileHint(`Only PDF and DOCX are allowed. Not added: ${skipped.join(", ")}`);
    }
    if (forCreate) setLinkedCreate((p) => [...p, ...next]);
    else setNewLinked((p) => [...p, ...next]);
    e.target.value = "";
  };

  function pickImportFile(file: File | null) {
    setImportErr(null);
    if (!file) {
      setImportFile(null);
      return;
    }
    if (!isAllowedAgreementMime(file.type, file.name)) {
      setImportErr("Use a PDF or DOCX file for import.");
      return;
    }
    setImportFile(file);
  }

  async function runImportExtract() {
    if (!importFile) {
      setImportErr("Choose a PDF or DOCX file first.");
      return;
    }
    setImportBusy(true);
    setImportErr(null);
    try {
      const data = await svoImportExtract(importFile);
      const count = mergeImportIntoForm(form, data);
      showToast.success({
        title: "Import applied",
        description:
          count > 0 ? `Filled ${count} field${count === 1 ? "" : "s"} from the document.` : "No matching fields in the document.",
      });
      setImportFile(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Import failed";
      setImportErr(msg);
      showToast.error({ title: "Could not import document", description: msg });
    } finally {
      setImportBusy(false);
    }
  }

  function buildValuePayload(v: SvoServiceOfferFormValues): SvoFormScalarPayload {
    return {
      serviceName: v.serviceName.trim(),
      serviceCode: v.serviceCode.trim(),
      standardPriceThb: v.standardPriceThb,
      billingCycle: v.billingCycle,
      paymentStructure: v.paymentStructure,
      customSplitNotes: v.customSplitNotes.trim(),
      unitOfMeasurement: v.unitOfMeasurement.trim(),
      description: v.description.trim(),
      minimumContractPeriod: v.minimumContractPeriod.trim(),
      internalNotes: v.internalNotes.trim(),
      status: v.status,
      defaultPaymentTerms:
        v.billingCycle === "CUSTOM"
          ? v.defaultPaymentTerms.map((r) => ({
              deliverables: r.deliverables.trim(),
              paymentPercent: r.paymentPercent,
            }))
          : [],
      charges: v.charges.map((r) => ({
        chargeName: r.chargeName.trim(),
        chargeType: r.chargeType,
        amount: r.amount,
        pricingType: r.pricingType,
        paymentTiming: r.paymentTiming,
        paymentTimingNote: r.paymentTimingNote.trim() || null,
        taxable: r.isTaxable,
        optional: r.isOptional,
      })),
    };
  }

  const onSubmit = form.handleSubmit(async (v) => {
    if (mode === "create") {
      setFileHint(null);
      await createMut.mutateAsync({
        values: buildValuePayload(v),
        agreement: null,
        linked: linkedCreate,
      });
    } else if (mode === "edit" && service) {
      if (replaceAgreement && !isAllowedAgreementMime(replaceAgreement.type, replaceAgreement.name)) {
        setFileHint("The agreement file must be PDF or DOCX.");
        return;
      }
      setFileHint(null);
      await updateMut.mutateAsync({
        id: service.id,
        values: buildValuePayload(v),
        agreementFile: replaceAgreement,
        keepLinkedIds,
        newLinkedFiles: newLinked,
      });
    }
    onSuccess();
  });

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <p className="mb-6 text-sm text-muted-foreground">
        Standard prices apply by default in contracts. Internal notes are never shown to clients.
      </p>
      <Form {...form}>
        <form onSubmit={onSubmit} className="space-y-4">
          {mode === "create" ? (
            <>
              <div
                className={`rounded-lg border border-dashed p-4 transition-colors sm:p-5 ${
                  importDragging ? "border-primary bg-primary/5" : "border-border bg-muted/15"
                }`}
                onDragEnter={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setImportDragging(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (e.currentTarget === e.target) setImportDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setImportDragging(false);
                  const f = e.dataTransfer.files?.[0];
                  pickImportFile(f ?? null);
                }}
              >
                <div className="flex gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-background shadow-sm ring-1 ring-border">
                    <FileUp className="size-5 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">Import from document</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Optional. PDF or DOCX. We suggest values from the text—always review before saving.
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <input
                    id="svo-import-file-input"
                    type="file"
                    accept={FILE_ACCEPT}
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      pickImportFile(f ?? null);
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById("svo-import-file-input")?.click()}
                  >
                    Choose file
                  </Button>
                  {importFile ? (
                    <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{importFile.name}</span>
                  ) : (
                    <span className="text-sm text-muted-foreground">No file selected</span>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    className="sm:ms-auto"
                    disabled={!importFile || importBusy}
                    onClick={() => void runImportExtract()}
                  >
                    {importBusy ? "Extracting…" : "Extract fields"}
                  </Button>
                </div>
                {importErr ? <p className="mt-2 text-sm text-destructive">{importErr}</p> : null}
              </div>
              <div className="relative flex items-center justify-center py-1">
                <div className="absolute inset-x-0 h-px bg-border" />
                <span className="relative bg-card px-3 text-xs font-medium text-muted-foreground">
                  Or enter details below
                </span>
              </div>
            </>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormTextInput form={form} name="serviceName" label="Service name" required />
            <FormTextInput form={form} name="serviceCode" label="Service code" required />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <FormMoneyInput
                form={form}
                name="standardPriceThb"
                label="Standard price"
                required
                currencyHint="THB"
              />
              <p className="text-xs text-muted-foreground">Base price used in contracts by default.</p>
            </div>
            <FormSelect
              form={form}
              name="billingCycle"
              label="Billing cycle"
              options={[...BILLING_OPTIONS]}
              required
            />
          </div>
          <ServiceChargesSection
            form={form}
            fields={chargeFields}
            append={appendCharge}
            remove={removeCharge}
          />
          {billingCycle === "CUSTOM" ? (
            <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">Default payment milestones</p>
                <p className="text-xs text-muted-foreground">
                  Describe what is delivered at each milestone and the share of the total service price invoiced
                  there. Payment amount percentages should total 100%.
                </p>
              </div>
              <div className="space-y-3">
                {fields.map((arrField, index) => (
                  <div
                    key={arrField.id}
                    className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
                  >
                    <FormField
                      control={form.control}
                      name={`defaultPaymentTerms.${index}.deliverables`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Deliverables</FormLabel>
                          <FormControl>
                            <Input
                              className="h-9"
                              placeholder="e.g. Blueprint approval, final handover"
                              {...field}
                              value={field.value ?? ""}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`defaultPaymentTerms.${index}.paymentPercent`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment amount %</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              step="0.01"
                              className="h-9"
                              value={Number.isFinite(field.value) ? String(field.value) : ""}
                              onChange={(e) => {
                                const v = e.target.value;
                                field.onChange(v === "" ? 0 : Number(v));
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9 shrink-0 text-muted-foreground"
                      disabled={fields.length <= 1}
                      aria-label="Remove milestone"
                      onClick={() => remove(index)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1"
                  onClick={() => append({ deliverables: "", paymentPercent: 0 })}
                >
                  <Plus className="size-4" />
                  Add milestone
                </Button>
                <p
                  className={
                    Math.abs(paymentSum - 100) > 0.01
                      ? "text-xs font-medium text-amber-700"
                      : "text-xs text-muted-foreground"
                  }
                >
                  Payment amounts total: {paymentSum.toFixed(2)}% (target 100%)
                </p>
              </div>
              {typeof form.formState.errors.defaultPaymentTerms?.message === "string" ? (
                <p className="text-sm text-destructive">{form.formState.errors.defaultPaymentTerms.message}</p>
              ) : null}
            </div>
          ) : null}
          {paymentStructure === "CUSTOM" ? (
            <div className="space-y-1">
              <FormTextarea form={form} name="customSplitNotes" label="Custom split details" rows={2} />
              <p className="text-xs text-muted-foreground">
                How instalments or milestones are split (for admin reference).
              </p>
            </div>
          ) : null}
          <FormTextarea
            form={form}
            name="description"
            label="Description"
            required
            rows={3}
            placeholder="What is included in this service"
          />

          {mode === "edit" && service ? (
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Service agreement template (optional)</p>
              {service.agreementTemplate ? (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-muted-foreground">{service.agreementTemplate.name}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void downloadSvoPersistedFile(service.agreementTemplate!)}
                  >
                    Download
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No agreement file on record yet.</p>
              )}
              <p className="text-xs text-muted-foreground">Replace (optional): PDF or DOCX</p>
              <InputFileRow
                file={replaceAgreement}
                onFile={setReplaceAgreement}
                onInvalidPick={() => setFileHint("Use PDF or DOCX only for the agreement template.")}
                accept={FILE_ACCEPT}
              />
            </div>
          ) : null}

          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Linked documents / templates (optional)</p>
            <p className="text-xs text-muted-foreground">Onboarding checklists, process guides, etc. PDF or DOCX only.</p>
            {mode === "edit" && service ? (
              <ul className="space-y-1.5">
                {(service.linkedDocuments ?? [])
                  .filter((d) => keepLinkedIds.includes(d.id))
                  .map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-2 py-1.5 text-sm"
                    >
                      <span className="min-w-0 truncate">{d.name}</span>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2"
                          onClick={() => void downloadSvoPersistedFile(d)}
                        >
                          Get
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="size-7"
                          aria-label={`Remove ${d.name}`}
                          onClick={() => setKeepLinkedIds((ids) => ids.filter((x) => x !== d.id))}
                        >
                          <X className="size-3.5" />
                        </Button>
                      </div>
                    </li>
                  ))}
                {newLinked.map((f, i) => (
                  <li
                    key={`new-${f.name}-${i}`}
                    className="flex items-center justify-between gap-2 rounded-md border border-dashed border-border px-2 py-1.5 text-sm"
                  >
                    <span className="min-w-0 truncate">{f.name} (new)</span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      onClick={() => setNewLinked((a) => a.filter((_, j) => j !== i))}
                    >
                      <X className="size-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}
            {mode === "create" ? (
              <ul className="space-y-1.5">
                {linkedCreate.map((f, i) => (
                  <li
                    key={`${f.name}-${i}`}
                    className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5 text-sm"
                  >
                    <span className="min-w-0 truncate">{f.name}</span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      onClick={() => setLinkedCreate((a) => a.filter((_, j) => j !== i))}
                    >
                      <X className="size-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div>
              <input
                type="file"
                className="text-sm file:mr-2 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-primary-foreground"
                accept={FILE_ACCEPT}
                multiple
                onChange={(e) => handleLinkedPick(e, mode === "create")}
              />
            </div>
          </div>

          <FormTextInput
            form={form}
            name="minimumContractPeriod"
            label="Minimum contract period (optional)"
            placeholder="e.g. 12 months"
          />
          <div className="space-y-1">
            <FormTextarea
              form={form}
              name="internalNotes"
              label="Internal notes (optional)"
              rows={2}
              placeholder="e.g. Coordinate with the BOI officer before confirming"
            />
            <p className="text-xs text-muted-foreground">Not visible to clients.</p>
          </div>
          <FormSelect form={form} name="status" label="Status" options={[...STATUS_OPTIONS]} required />
          {fileHint ? <p className="text-sm text-destructive">{fileHint}</p> : null}

          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-6">
            <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Create service" : "Save changes"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

function InputFileRow({
  file,
  onFile,
  onInvalidPick,
  accept,
}: {
  file: File | null;
  onFile: (f: File | null) => void;
  onInvalidPick?: () => void;
  accept: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      {file ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5 text-sm">
          <span className="min-w-0 truncate">{file.name}</span>
          <Button type="button" size="sm" variant="ghost" onClick={() => onFile(null)}>
            Clear
          </Button>
        </div>
      ) : null}
      <input
        type="file"
        className="text-sm file:mr-2 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-primary-foreground"
        accept={accept}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          if (isAllowedAgreementMime(f.type, f.name)) onFile(f);
          else onInvalidPick?.();
        }}
      />
    </div>
  );
}
