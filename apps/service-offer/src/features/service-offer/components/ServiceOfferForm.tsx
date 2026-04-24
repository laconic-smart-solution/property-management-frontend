import { useEffect, useState } from "react";
import {
  Button,
  Form,
  FormTextarea,
  FormTextInput,
  FormSelect,
  FormMoneyInput,
  useForm,
  zodResolver,
} from "@repo/ui";
import { useWatch } from "react-hook-form";
import { isAllowedAgreementMime } from "@service-offer/shared/lib/svo-file-encode";
import { downloadSvoPersistedFile } from "@service-offer/shared/lib/svo-download-file";
import {
  useSvoCreateServiceOffer,
  useSvoUpdateServiceOffer,
} from "@service-offer/shared/queries/svo-service-offer.query";
import type { SvoServiceOffer } from "@service-offer/shared/types/svo-api.types";
import {
  svoServiceOfferFormSchema,
  type SvoServiceOfferFormValues,
} from "@service-offer/features/service-offer/schemas/service-offer-form.schema";
import type { SvoFormScalarPayload } from "@service-offer/shared/services/svo-service-offer-payload";
import { X } from "lucide-react";

const BILLING_OPTIONS = [
  { value: "ONE_TIME", label: "One-time" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "ANNUAL", label: "Annual" },
] as const;

const PAYMENT_OPTIONS = [
  { value: "FULL", label: "Full Payment" },
  { value: "SPLIT_70_30", label: "70-30" },
  { value: "SPLIT_50_50", label: "50-50" },
  { value: "CUSTOM", label: "Custom Split" },
] as const;

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "ACTIVE" },
  { value: "INACTIVE", label: "INACTIVE" },
] as const;

const FILE_ACCEPT =
  ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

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
  };
}

const emptyDefaults: SvoServiceOfferFormValues = {
  serviceName: "",
  serviceCode: "",
  standardPriceThb: 0,
  billingCycle: "MONTHLY",
  paymentStructure: "FULL",
  customSplitNotes: "",
  unitOfMeasurement: "",
  description: "",
  minimumContractPeriod: "",
  internalNotes: "",
  status: "ACTIVE",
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
  const pending = createMut.isPending || updateMut.isPending;

  const form = useForm<SvoServiceOfferFormValues>({
    resolver: zodResolver(svoServiceOfferFormSchema),
    defaultValues: emptyDefaults,
  });

  const [agreementCreate, setAgreementCreate] = useState<File | null>(null);
  const [linkedCreate, setLinkedCreate] = useState<File[]>([]);
  const [replaceAgreement, setReplaceAgreement] = useState<File | null>(null);
  const [newLinked, setNewLinked] = useState<File[]>([]);
  const [keepLinkedIds, setKeepLinkedIds] = useState<string[]>([]);
  const [fileHint, setFileHint] = useState<string | null>(null);

  const paymentStructure = useWatch({
    control: form.control,
    name: "paymentStructure",
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [mode, service?.id]);

  useEffect(() => {
    setFileHint(null);
    if (mode === "edit" && service) {
      form.reset(formDefaultsFromService(service));
      setKeepLinkedIds((service.linkedDocuments ?? []).map((d) => d.id));
      setReplaceAgreement(null);
      setNewLinked([]);
      setAgreementCreate(null);
      setLinkedCreate([]);
    } else if (mode === "create") {
      form.reset(emptyDefaults);
      setAgreementCreate(null);
      setLinkedCreate([]);
      setReplaceAgreement(null);
      setNewLinked([]);
      setKeepLinkedIds([]);
    }
  }, [mode, service, form]);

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
    };
  }

  const onSubmit = form.handleSubmit(async (v) => {
    if (mode === "create") {
      if (!agreementCreate) {
        setFileHint("Please attach a service agreement (PDF or DOCX).");
        return;
      }
      if (!isAllowedAgreementMime(agreementCreate.type, agreementCreate.name)) {
        setFileHint("The agreement file must be PDF or DOCX.");
        return;
      }
      setFileHint(null);
      await createMut.mutateAsync({
        values: buildValuePayload(v),
        agreement: agreementCreate,
        linked: linkedCreate,
      });
    } else if (mode === "edit" && service) {
      if (!service.agreementTemplate && !replaceAgreement) {
        setFileHint("Upload a service agreement template.");
        return;
      }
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
          <div className="grid gap-4 sm:grid-cols-2">
            <FormSelect
              form={form}
              name="paymentStructure"
              label="Payment structure"
              options={[...PAYMENT_OPTIONS]}
              required
            />
            <FormTextInput
              form={form}
              name="unitOfMeasurement"
              label="Unit of measurement"
              required
              placeholder="e.g. per application / per address / per month"
            />
          </div>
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

          {mode === "create" ? (
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">
                Service agreement template <span className="text-destructive">*</span>
              </p>
              <p className="text-xs text-muted-foreground">PDF or DOCX only. Included in the contract by default.</p>
              <InputFileRow
                file={agreementCreate}
                onFile={(f) => setAgreementCreate(f)}
                onInvalidPick={() => setFileHint("Use PDF or DOCX only for the agreement template.")}
                accept={FILE_ACCEPT}
              />
            </div>
          ) : service ? (
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">
                Service agreement template <span className="text-destructive">*</span>
              </p>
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
                <p className="text-sm text-amber-700">No file on record — upload a template.</p>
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
