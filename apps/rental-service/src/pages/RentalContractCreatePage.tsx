import {
  additionalFormDefaultValues,
  asContractApisForFrm,
  buildContractMentionVariables,
  ContractTermDateFields,
  createRentalContractApis,
  DynamicAdditionalFormSection,
  parseAgreedPaymentAmountThb,
  RENTAL_CONTRACT_BILLING_CYCLES,
  RENTAL_CONTRACT_PROPERTY_ENTITY_TYPES,
  rentalContractBaseSchema,
  useCreateRentalContractMutation,
  useFrmFormQuery,
  useFrmFormsQuery,
  type RentalContractBaseFormValues,
  type RentalContractCreateBody,
  type RentalContractPropertyEntityType,
} from "@repo/rental-contract";
import { readSessionFromCookies } from "@repo/auth-shared";
import { usePermissionAuthorization } from "@repo/admin-access";
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormMoneyInput,
  FormSelect,
  FormTextInput,
  showToast,
  useForm,
  zodResolver,
  type Resolver,
} from "@repo/ui";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { MaintenanceRequestFeesSection } from "@rental-service/features/contracts/MaintenanceRequestFeesSection";
import { useEffect, useMemo, useRef, useState } from "react";
import { useWatch } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "@rental-service/components/PageHeader";
import { ContractEntityCombobox } from "@rental-service/features/contracts/ContractEntityCombobox";
import { ContractHoldingDepositBanner } from "@rental-service/features/contracts/ContractHoldingDepositBanner";
import { ContractSelectedUnitPanel } from "@rental-service/features/contracts/ContractSelectedUnitPanel";
import { LilyUserCombobox } from "@rental-service/features/contracts/LilyUserCombobox";
import {
  useActiveHoldingDepositForUnit,
  useHoldingDepositDetail,
} from "@rental-service/shared/queries/holding-deposit.query";
import { RENTAL_HDA_READ_PERMISSION_CODES } from "@rental-service/lib/holding-deposit-permissions";
import { useLilyUserById } from "@rental-service/shared/queries/lily-users.query";
import { usePrtyUnitDetail } from "@rental-service/shared/queries/prty-unit-detail.query";

function billingCycleLabel(c: string): string {
  return c
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (x) => x.toUpperCase());
}

const PROPERTY_ENTITY_LABEL: Record<RentalContractPropertyEntityType, string> = {
  PROJECT: "Project",
  BUILDING: "Building",
  FLOOR: "Floor",
  UNIT: "Unit",
};

function isPropertyEntityType(s: unknown): s is RentalContractPropertyEntityType {
  return s === "PROJECT" || s === "BUILDING" || s === "FLOOR" || s === "UNIT";
}

function toCreateBody(
  v: RentalContractBaseFormValues,
  holdingDepositAgreementId: number | null,
  submittedByUserId?: number,
  additionalFormValues?: Array<{ inputId: number; value?: string | null }>,
): RentalContractCreateBody {
  return {
    customerUserId: v.customerUserId,
    entityType: v.entityType,
    entityId: v.entityId,
    contractStartDate: v.contractStartDate,
    contractEndDate: v.contractEndDate,
    contractTermMonths: v.contractTermMonths,
    invoiceDueDayOfMonth: Number(v.invoiceDueDayOfMonth),
    renew: false,
    billingCycle: v.billingCycle,
    cancellationNoticePeriod: v.cancellationNoticePeriod,
    agreedPaymentAmountThb: Number(v.agreedPaymentAmountThb),
    ...(parseAgreedPaymentAmountThb(v.securityDepositThb) != null
      ? { securityDepositThb: parseAgreedPaymentAmountThb(v.securityDepositThb) }
      : {}),
    additionalFormId: v.additionalFormId ?? null,
    submittedByUserId,
    additionalFormValues,
    maintenanceRequestFees: (v.maintenanceRequestFees ?? []).map((row) => ({
      feeTypeId: Number(row.feeTypeId),
      customerFeePercentage: Number(row.customerFeePercentage),
      ownerFeePercentage: Number(row.ownerFeePercentage),
    })),
    ...(holdingDepositAgreementId != null && holdingDepositAgreementId > 0
      ? { holdingDepositAgreementId }
      : {}),
  };
}

function toSubmissionValue(raw: unknown): string | null {
  if (raw == null) return null;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof raw === "number" || typeof raw === "boolean") return String(raw);
  if (Array.isArray(raw)) return raw.length > 0 ? raw.join(", ") : null;
  return JSON.stringify(raw);
}

function collectAdditionalFormValues(
  frmForm: { inputs?: Array<{ id?: number; fieldName: string }> } | null,
  values: RentalContractBaseFormValues,
): Array<{ inputId: number; value?: string | null }> {
  if (!frmForm?.inputs?.length) return [];
  const rows: Array<{ inputId: number; value?: string | null }> = [];
  for (const input of frmForm.inputs) {
    if (input.id == null) continue;
    rows.push({
      inputId: input.id,
      value: toSubmissionValue((values as Record<string, unknown>)[input.fieldName]),
    });
  }
  return rows;
}

function parsePositiveIntParam(raw: string | null): number | null {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

const STEP1_FIELDS: (keyof RentalContractBaseFormValues)[] = [
  "customerUserId",
  "entityType",
  "entityId",
  "billingCycle",
  "contractStartDate",
  "contractTermMonths",
  "contractEndDate",
  "invoiceDueDayOfMonth",
  "cancellationNoticePeriod",
  "agreedPaymentAmountThb",
  "securityDepositThb",
];

export function RentalContractCreatePage() {
  const navigate = useNavigate();
  const { hasSomePermission, isLoading: permsLoading } = usePermissionAuthorization();
  const canReadHoldingDeposit =
    !permsLoading && hasSomePermission(RENTAL_HDA_READ_PERMISSION_CODES);
  const [searchParams] = useSearchParams();
  const presetCustomerUserId = parsePositiveIntParam(searchParams.get("customerUserId"));
  const presetEntityTypeRaw = searchParams.get("entityType");
  const presetEntityId = parsePositiveIntParam(searchParams.get("entityId"));
  const presetEntityType = isPropertyEntityType(presetEntityTypeRaw) ? presetEntityTypeRaw : null;
  const presetHoldingDepositAgreementId = parsePositiveIntParam(
    searchParams.get("holdingDepositAgreementId"),
  );
  const entityPrefillLocked =
    presetHoldingDepositAgreementId != null &&
    presetEntityType === "UNIT" &&
    presetEntityId != null;

  const apis = useMemo(() => createRentalContractApis(), []);
  const frmApis = useMemo(() => asContractApisForFrm(apis), [apis]);
  const formsQ = useFrmFormsQuery(frmApis);
  const createMut = useCreateRentalContractMutation(apis);
  const [wizardStep, setWizardStep] = useState<1 | 2>(1);

  const buildDefaults = useMemo(
    (): RentalContractBaseFormValues => ({
      customerUserId: presetCustomerUserId ?? 0,
      entityType: presetEntityType ?? "UNIT",
      entityId: presetEntityId ?? 0,
      contractStartDate: "",
      contractEndDate: "",
      contractTermMonths: 12,
      invoiceDueDayOfMonth: 1,
      billingCycle: "MONTHLY",
      cancellationNoticePeriod: 30,
      additionalFormId: null,
      maintenanceRequestFees: [],
      agreedPaymentAmountThb: 0,
      securityDepositThb: undefined,
      ...additionalFormDefaultValues(null),
    }),
    [presetCustomerUserId, presetEntityType, presetEntityId],
  );

  const form = useForm<RentalContractBaseFormValues>({
    defaultValues: buildDefaults,
    resolver: zodResolver(
      rentalContractBaseSchema,
    ) as unknown as Resolver<RentalContractBaseFormValues>,
    mode: "onBlur",
  });

  const { control, handleSubmit, reset, setValue, trigger } = form;
  const entityTypeWatch = useWatch({ control, name: "entityType" });
  const entityIdWatch = useWatch({ control, name: "entityId" });
  const customerUserIdWatch = useWatch({ control, name: "customerUserId" });
  const additionalFormId = useWatch({ control, name: "additionalFormId" });
  const billingCycleWatch = useWatch({ control, name: "billingCycle" });
  const startDateWatch = useWatch({ control, name: "contractStartDate" });
  const endDateWatch = useWatch({ control, name: "contractEndDate" });
  const invoiceDueDayWatch = useWatch({ control, name: "invoiceDueDayOfMonth" });
  const cancellationNoticeWatch = useWatch({ control, name: "cancellationNoticePeriod" });
  const agreedPaymentWatch = useWatch({ control, name: "agreedPaymentAmountThb" });

  const propertyEntityKind: RentalContractPropertyEntityType = isPropertyEntityType(entityTypeWatch)
    ? entityTypeWatch
    : "UNIT";

  const linkedUnitId =
    entityTypeWatch === "UNIT" && typeof entityIdWatch === "number" && entityIdWatch > 0
      ? entityIdWatch
      : entityPrefillLocked
        ? presetEntityId
        : null;

  const customerUserQ = useLilyUserById(
    typeof customerUserIdWatch === "number" && customerUserIdWatch > 0 ? customerUserIdWatch : null,
  );
  const linkedUnitQ = usePrtyUnitDetail(linkedUnitId);

  const mentionVariables = useMemo(
    () =>
      buildContractMentionVariables({
        customer: customerUserQ.data
          ? {
              firstName: customerUserQ.data.firstName,
              lastName: customerUserQ.data.lastName,
              email: customerUserQ.data.email,
              username: customerUserQ.data.username,
            }
          : null,
        services: [],
        agreedPaymentAmountThb:
          typeof agreedPaymentWatch === "number" ? agreedPaymentWatch : Number(agreedPaymentWatch),
        billingCycle: billingCycleWatch,
        contractStartDate: typeof startDateWatch === "string" ? startDateWatch : null,
        contractEndDate: typeof endDateWatch === "string" ? endDateWatch : null,
        invoiceDueDayOfMonth:
          typeof invoiceDueDayWatch === "number" ? invoiceDueDayWatch : null,
        cancellationNoticePeriod:
          typeof cancellationNoticeWatch === "number" ? cancellationNoticeWatch : null,
        contractId: null,
        propertyEntityType: entityTypeWatch ?? null,
        unit: linkedUnitQ.data
          ? {
              name: linkedUnitQ.data.name,
              code: linkedUnitQ.data.code,
              pricePerMonth: linkedUnitQ.data.pricePerMonth,
              floorDisplayName: linkedUnitQ.data.floorDisplayName,
            }
          : null,
      }),
    [
      customerUserQ.data,
      agreedPaymentWatch,
      billingCycleWatch,
      startDateWatch,
      endDateWatch,
      invoiceDueDayWatch,
      cancellationNoticeWatch,
      entityTypeWatch,
      linkedUnitQ.data,
    ],
  );

  const presetHdaQ = useHoldingDepositDetail(presetHoldingDepositAgreementId, {
    enabled: canReadHoldingDeposit,
  });
  const activeHdaQ = useActiveHoldingDepositForUnit(linkedUnitId, {
    customerUserId:
      typeof customerUserIdWatch === "number" && customerUserIdWatch > 0
        ? customerUserIdWatch
        : null,
    enabled: canReadHoldingDeposit && presetHoldingDepositAgreementId == null,
  });
  const holdingDepositAgreement =
    presetHoldingDepositAgreementId != null && presetHdaQ.data?.status === "ACTIVE"
      ? presetHdaQ.data
      : activeHdaQ.data ?? null;
  const holdingDepositFromPreset = presetHoldingDepositAgreementId != null;

  const billingOptions = useMemo(
    () =>
      RENTAL_CONTRACT_BILLING_CYCLES.map((v) => ({
        value: v,
        label: billingCycleLabel(v),
      })),
    [],
  );

  const formOptions = useMemo(
    () =>
      (formsQ.data ?? []).map((f) => ({
        value: String(f.id),
        label: f.name,
      })),
    [formsQ.data],
  );

  const entityTypeSelectOptions = useMemo(
    () =>
      RENTAL_CONTRACT_PROPERTY_ENTITY_TYPES.map((v) => ({
        value: v,
        label: PROPERTY_ENTITY_LABEL[v],
      })),
    [],
  );

  const additionalFormIdNum =
    typeof additionalFormId === "number" && additionalFormId > 0 ? additionalFormId : null;
  const frmQ = useFrmFormQuery(frmApis, additionalFormIdNum);
  const frmTemplate =
    additionalFormIdNum != null && frmQ.data?.id === additionalFormIdNum ? frmQ.data : null;

  const submittedByUserId = useMemo(() => {
    const userId = readSessionFromCookies()?.user?.id;
    return typeof userId === "number" && userId > 0 ? userId : undefined;
  }, []);

  const [appliedTemplateRevision, setAppliedTemplateRevision] = useState<string | null>(null);
  const templateRevision = frmTemplate
    ? `${frmTemplate.id}:${frmTemplate.updatedAt ?? ""}`
    : null;

  useEffect(() => {
    if (!frmTemplate?.id || templateRevision == null) {
      if (appliedTemplateRevision != null) setAppliedTemplateRevision(null);
      return;
    }
    if (appliedTemplateRevision === templateRevision) return;
    reset({ ...form.getValues(), ...additionalFormDefaultValues(frmTemplate) });
    setAppliedTemplateRevision(templateRevision);
  }, [frmTemplate, templateRevision, appliedTemplateRevision, form, reset]);

  const renderableFrmTemplate =
    frmTemplate && appliedTemplateRevision === templateRevision ? frmTemplate : null;

  const step2TemplateLoading =
    additionalFormIdNum != null &&
    !frmQ.isError &&
    (frmQ.isLoading || frmQ.isFetching || Boolean(frmTemplate && !renderableFrmTemplate));

  const totalSteps = 2;
  const hasAdditionalAnswersStep =
    additionalFormIdNum != null && renderableFrmTemplate != null;

  useEffect(() => {
    document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
  }, [wizardStep]);

  const prevEntityTypeRef = useRef(entityTypeWatch);
  useEffect(() => {
    if (entityPrefillLocked) return;
    if (prevEntityTypeRef.current !== entityTypeWatch) {
      setValue("entityId", 0, { shouldValidate: true, shouldDirty: true });
      prevEntityTypeRef.current = entityTypeWatch;
    }
  }, [entityTypeWatch, setValue, entityPrefillLocked]);

  const goNext = async () => {
    const valid = await form.trigger(STEP1_FIELDS, { shouldFocus: true });
    if (!valid) {
      showToast.error({
        title: "Review contract details",
        description: "Fix the highlighted fields before continuing.",
      });
      return;
    }
    setWizardStep(2);
  };

  const submitContract = handleSubmit(
    async (values) => {
      try {
        const aid = values.additionalFormId;
        const tmplForSubmission =
          typeof aid === "number" && aid > 0 && frmQ.data?.id === aid ? frmQ.data : null;
        const additionalFormValues = collectAdditionalFormValues(tmplForSubmission, values);
        const created = await createMut.mutateAsync(
          toCreateBody(
            values,
            presetHoldingDepositAgreementId ?? holdingDepositAgreement?.id ?? null,
            submittedByUserId,
            additionalFormValues,
          ),
        );
        showToast.success({ title: "Rental contract created" });
        navigate(`/rental-service/${created.id}`, { replace: true });
      } catch (e) {
        showToast.error({
          title: "Could not create rental contract",
          description: e instanceof Error ? e.message : "Unknown error",
        });
      }
    },
    () => {
      showToast.error({
        title: "Check the form",
        description: "Fix validation errors before submitting.",
      });
    },
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <PageHeader
        breadcrumbs={[
          { label: "Rental service", to: "/rental-service" },
          { label: "New rental contract" },
        ]}
        title="New rental contract"
        description={
          holdingDepositFromPreset
            ? "Customer and unit are prefilled from the holding deposit agreement."
            : "Create a rental service contract in two steps: core terms first, then optional template answers."
        }
      />

      <nav
        className="border-border bg-card rounded-xl border p-4 shadow-sm"
        aria-label={`Step ${wizardStep} of ${totalSteps}`}
      >
        <ol className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <li className="flex flex-1 items-center gap-3">
            <div
              className={
                wizardStep >= 1
                  ? "bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                  : "bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
              }
              aria-current={wizardStep === 1 ? "step" : undefined}
            >
              {wizardStep > 1 ? <Check className="size-4" aria-hidden /> : "1"}
            </div>
            <div className="min-w-0">
              <p className="text-foreground font-medium leading-tight">Contract details</p>
              <p className="text-muted-foreground text-xs leading-snug">
                Customer, unit, billing, contract dates, and maintenance fees—these fields will
                not be displayed in the contract PDF file.
              </p>
            </div>
          </li>
          <div
            className="border-border mx-4 hidden h-px flex-1 border-t border-dashed sm:block"
            aria-hidden
          />
          <li className="flex flex-1 items-center gap-3 sm:justify-end">
            <div
              className={
                wizardStep >= 2
                  ? "bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                  : "bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
              }
              aria-current={wizardStep === 2 ? "step" : undefined}
            >
              2
            </div>
            <div className="min-w-0">
              <p className="text-foreground font-medium leading-tight">Additional answers</p>
              <p className="text-muted-foreground text-xs leading-snug">
                Choose an optional template, then answer its fields—or skip straight to creation.
                These answers will be displayed in the contract PDF file.
              </p>
            </div>
          </li>
        </ol>
      </nav>

      {wizardStep === 1 && holdingDepositAgreement ? (
        <ContractHoldingDepositBanner
          agreement={holdingDepositAgreement}
          emphasized={holdingDepositFromPreset}
        />
      ) : null}

      <Form {...form}>
        <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <div className={`grid gap-4 sm:grid-cols-2 ${wizardStep !== 1 ? "hidden" : ""}`}>
            <FormField
              control={form.control}
              name="customerUserId"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>
                    Customer user <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <LilyUserCombobox
                      value={typeof field.value === "number" && field.value > 0 ? field.value : null}
                      onChange={(id) => field.onChange(id)}
                      invalid={Boolean(form.formState.errors.customerUserId)}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />

            {entityPrefillLocked ? (
              <div className="sm:col-span-2 space-y-3">
                <p className="text-sm font-medium">Property unit</p>
                <ContractSelectedUnitPanel unitId={presetEntityId} />
              </div>
            ) : (
              <>
                <FormSelect
                  form={form}
                  name="entityType"
                  label="Entity type"
                  options={entityTypeSelectOptions}
                  required
                />
                <FormField
                  control={form.control}
                  name="entityId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {PROPERTY_ENTITY_LABEL[propertyEntityKind]}{" "}
                        <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <ContractEntityCombobox
                          entityKind={propertyEntityKind}
                          value={
                            typeof field.value === "number" && field.value > 0 ? field.value : null
                          }
                          onChange={(id) => {
                            field.onChange(id);
                            void trigger("entityId");
                          }}
                          invalid={Boolean(form.formState.errors.entityId)}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                {entityTypeWatch === "UNIT" ? (
                  <ContractSelectedUnitPanel
                    unitId={typeof entityIdWatch === "number" ? entityIdWatch : null}
                    className="sm:col-span-2"
                  />
                ) : null}
              </>
            )}

            <FormSelect form={form} name="billingCycle" label="Billing cycle" options={billingOptions} required />
            <FormTextInput
              form={form}
              name="invoiceDueDayOfMonth"
              label="Payment due day (of month)"
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={31}
              placeholder="e.g. 15"
            />
            <ContractTermDateFields form={form as never} />
            <FormTextInput
              form={form}
              name="cancellationNoticePeriod"
              label="Cancellation notice (days)"
              type="number"
              required
              min={0}
            />
            <FormMoneyInput
              form={form}
              name="agreedPaymentAmountThb"
              label="Agreed rent amount (THB)"
              required
            />
            <FormMoneyInput
              form={form}
              name="securityDepositThb"
              label="Security deposit (THB)"
              allowEmpty
            />

            <MaintenanceRequestFeesSection form={form} apis={apis} />
          </div>

          {wizardStep === 2 ? (
            <div className="space-y-4">
              <div className="border-border bg-muted/25 rounded-xl border p-4 sm:p-5">
                <p className="text-foreground text-sm font-medium">Template</p>
                <p className="text-muted-foreground mt-1 text-xs leading-snug">
                  Pick an optional Lily form template; answer fields appear below when the template
                  loads.
                </p>
                <div className="mt-4 max-w-lg">
                  <FormSelect
                    form={form}
                    name="additionalFormId"
                    label="Additional form template (optional)"
                    options={formOptions}
                    placeholder="No additional form"
                    valueType="number"
                    disabled={formsQ.isLoading}
                  />
                </div>
                {formsQ.isError ? (
                  <p className="text-destructive mt-3 text-xs">
                    Could not load form templates. The list above may stay empty.
                  </p>
                ) : null}
              </div>

              {additionalFormIdNum != null && frmQ.isError ? (
                <div className="border-border bg-card rounded-xl border border-destructive/30 p-6 text-center">
                  <p className="text-destructive text-sm font-medium">Could not load this form template.</p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    Pick another template above, choose “No additional form”, or go back.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4"
                    onClick={() => setWizardStep(1)}
                  >
                    Back to details
                  </Button>
                </div>
              ) : step2TemplateLoading ? (
                <div className="border-border bg-muted/40 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Loading template fields…
                </div>
              ) : hasAdditionalAnswersStep ? (
                <DynamicAdditionalFormSection
                  form={form as never}
                  frmForm={renderableFrmTemplate}
                  title="Additional form"
                  description="These answers are saved with your rental contract when you create it. Type @ inside any rich-text field to insert a contract variable."
                  apis={frmApis}
                  mentionVariables={mentionVariables}
                />
              ) : (
                <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8">
                  <p className="text-foreground text-center text-sm font-medium">Almost there</p>
                  <p className="text-muted-foreground mx-auto mt-2 max-w-md text-center text-sm">
                    Pick a template above to show answer fields here, or create the rental contract
                    with only core details.
                  </p>
                </div>
              )}
            </div>
          ) : null}

          <div className="border-border flex flex-col gap-4 border-t pt-8 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {wizardStep === 2 ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-2"
                    onClick={() => setWizardStep(1)}
                    disabled={createMut.isPending}
                  >
                    <ArrowLeft className="size-4" aria-hidden />
                    Back
                  </Button>
                  <Button type="button" variant="ghost" asChild>
                    <Link to="/rental-service">Cancel</Link>
                  </Button>
                </>
              ) : (
                <Button type="button" variant="outline" asChild>
                  <Link to="/rental-service">Cancel</Link>
                </Button>
              )}
            </div>

            <div className="flex justify-end gap-2">
              {wizardStep === 1 ? (
                <Button type="button" className="min-w-[7.75rem] gap-2" onClick={() => void goNext()}>
                  Next
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
              ) : (
                <Button
                  type="button"
                  className="min-w-[11rem] gap-2"
                  disabled={createMut.isPending}
                  onClick={() => void submitContract()}
                >
                  {createMut.isPending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                      Creating…
                    </>
                  ) : (
                    <>
                      Create rental contract
                      <Check className="size-4 opacity-90" aria-hidden />
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}
