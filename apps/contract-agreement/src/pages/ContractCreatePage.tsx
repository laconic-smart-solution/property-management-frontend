import {
  additionalFormDefaultValues,
  buildContractMentionVariables,
  createContractApis,
  DynamicAdditionalFormSection,
  MaintenanceRequestFeeTypeCombobox,
  SERVICE_CONTRACT_BILLING_CYCLES,
  SERVICE_CONTRACT_PROPERTY_ENTITY_TYPES,
  ContractPaymentTermsSection,
  serviceContractBaseSchema,
  useContractPaymentTermsPrefill,
  useCreateServiceContractMutation,
  useSvoServiceOffersDetails,
  useFrmFormQuery,
  useFrmFormsQuery,
  parseAgreedPaymentAmountThb,
  validateAgreedPaymentForZeroCatalog,
  type ServiceContractBaseFormValues,
  type ServiceContractCreateBody,
  type ServiceContractPropertyEntityType,
} from "@repo/contract";
import { readSessionFromCookies } from "@repo/auth-shared";
import { usePermissionAuthorization } from "@repo/admin-access";
import {
  Button,
  Form,
  FormCheckbox,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormSelect,
  FormMoneyInput,
  FormTextInput,
  showToast,
  useForm,
  zodResolver,
  type Resolver,
} from "@repo/ui";
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useWatch } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "@contract-agreement/components/PageHeader";
import { ContractEntityCombobox } from "@contract-agreement/features/contracts/ContractEntityCombobox";
import { ContractHoldingDepositBanner } from "@contract-agreement/features/contracts/ContractHoldingDepositBanner";
import { ContractSelectedUnitPanel } from "@contract-agreement/features/contracts/ContractSelectedUnitPanel";
import { LilyUserCombobox } from "@contract-agreement/features/contracts/LilyUserCombobox";
import { ServiceOffersMultiCombobox } from "@contract-agreement/features/contracts/ServiceOffersMultiCombobox";
import {
  useActiveHoldingDepositForUnit,
  useHoldingDepositDetail,
} from "@contract-agreement/shared/queries/holding-deposit.query";
import { holdingDepositPermissionCodesFor } from "@contract-agreement/lib/holding-deposit-permissions";
import { useLilyUserById } from "@contract-agreement/shared/queries/lily-users.query";
import { usePrtyUnitDetail } from "@contract-agreement/shared/queries/prty-unit-detail.query";

function billingCycleLabel(c: string): string {
  return c
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (x) => x.toUpperCase());
}

const PROPERTY_ENTITY_LABEL: Record<ServiceContractPropertyEntityType, string> = {
  PROJECT: "Project",
  BUILDING: "Building",
  FLOOR: "Floor",
  UNIT: "Unit",
};

function isPropertyEntityType(s: unknown): s is ServiceContractPropertyEntityType {
  return s === "PROJECT" || s === "BUILDING" || s === "FLOOR" || s === "UNIT";
}

function toCreateContractBody(
  v: ServiceContractBaseFormValues,
  submittedByUserId?: number,
  additionalFormValues?: Array<{ inputId: number; value?: string | null }>,
): ServiceContractCreateBody {
  const hasEntity =
    v.entityType != null && v.entityId != null && v.entityId > 0;
  const agreed = parseAgreedPaymentAmountThb(v.agreedPaymentAmountThb);
  return {
    customerUserId: v.customerUserId,
    serviceIds: v.serviceIds,
    serviceId: v.serviceIds.length > 0 ? v.serviceIds[0] : undefined,
    ...(hasEntity ? { entityType: v.entityType, entityId: v.entityId } : {}),
    contractStartDate: v.contractStartDate,
    contractEndDate: v.contractEndDate,
    ...(v.billingCycle !== "CUSTOM"
      ? { invoiceDueDayOfMonth: Number(v.invoiceDueDayOfMonth) }
      : {}),
    renew: v.renew,
    billingCycle: v.billingCycle,
    cancellationNoticePeriod: v.cancellationNoticePeriod,
    additionalFormId: v.additionalFormId ?? null,
    submittedByUserId,
    additionalFormValues,
    maintenanceRequestFees: (v.maintenanceRequestFees ?? []).map((row) => ({
      feeTypeId: Number(row.feeTypeId),
      customerFeePercentage: Number(row.customerFeePercentage),
      ownerFeePercentage: Number(row.ownerFeePercentage),
    })),
    paymentTerms:
      v.billingCycle === "CUSTOM"
        ? (v.paymentTerms ?? []).map((row) => ({
            serviceOfferId:
              row.serviceOfferId != null && row.serviceOfferId > 0
                ? row.serviceOfferId
                : undefined,
            deliverables: row.deliverables.trim(),
            paymentPercent: Number(row.paymentPercent),
          }))
        : [],
    ...(agreed != null ? { agreedPaymentAmountThb: agreed } : {}),
  };
}

function toSubmissionValue(raw: unknown): string | null {
  if (raw == null) {
    return null;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof raw === "number" || typeof raw === "boolean") {
    return String(raw);
  }
  if (Array.isArray(raw)) {
    return raw.length > 0 ? raw.join(", ") : null;
  }
  return JSON.stringify(raw);
}

function collectAdditionalFormValues(
  frmForm: { inputs?: Array<{ id?: number; fieldName: string }> } | null,
  values: ServiceContractBaseFormValues,
): Array<{ inputId: number; value?: string | null }> {
  if (!frmForm?.inputs?.length) {
    return [];
  }
  const rows: Array<{ inputId: number; value?: string | null }> = [];
  for (const input of frmForm.inputs) {
    if (input.id == null) {
      continue;
    }
    const rawValue = (values as Record<string, unknown>)[input.fieldName];
    const value = toSubmissionValue(rawValue);
    rows.push({ inputId: input.id, value });
  }
  return rows;
}

function parsePositiveIntParam(raw: string | null): number | null {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Fields validated before showing the optional additional-form step. */
const STEP1_FIELD_NAMES: (keyof ServiceContractBaseFormValues)[] = [
  "customerUserId",
  "serviceIds",
  "billingCycle",
  "entityType",
  "entityId",
  "contractStartDate",
  "contractEndDate",
  "invoiceDueDayOfMonth",
  "cancellationNoticePeriod",
  "agreedPaymentAmountThb",
  "renew",
];

export function ContractCreatePage() {
  const navigate = useNavigate();
  const { hasSomePermission, isLoading: permsLoading } = usePermissionAuthorization();
  const canReadHoldingDeposit =
    !permsLoading && hasSomePermission(holdingDepositPermissionCodesFor("read"));
  const [searchParams] = useSearchParams();
  const presetServiceId = parsePositiveIntParam(searchParams.get("serviceId"));
  const presetCustomerUserId = parsePositiveIntParam(searchParams.get("customerUserId"));
  const presetEntityTypeRaw = searchParams.get("entityType");
  const presetEntityId = parsePositiveIntParam(searchParams.get("entityId"));
  const presetEntityType = isPropertyEntityType(presetEntityTypeRaw)
    ? presetEntityTypeRaw
    : null;
  const presetHoldingDepositAgreementId = parsePositiveIntParam(
    searchParams.get("holdingDepositAgreementId"),
  );
  const entityPrefillLocked =
    presetHoldingDepositAgreementId != null &&
    presetEntityType === "UNIT" &&
    presetEntityId != null;

  const apis = useMemo(() => createContractApis(), []);
  const formsQ = useFrmFormsQuery(apis);
  const createMut = useCreateServiceContractMutation(apis);

  const [wizardStep, setWizardStep] = useState<1 | 2>(1);
  const [billingCycleMismatch, setBillingCycleMismatch] = useState<string | null>(null);
  const paymentTermsTouchedRef = useRef(false);

  const formOptions = useMemo(
    () =>
      (formsQ.data ?? []).map((f) => ({
        value: String(f.id),
        label: f.name,
      })),
    [formsQ.data],
  );

  const billingOptions = useMemo(
    () =>
      SERVICE_CONTRACT_BILLING_CYCLES.map((v) => ({
        value: v,
        label: billingCycleLabel(v),
      })),
    [],
  );

  const buildDefaults = useMemo(
    () => (): ServiceContractBaseFormValues => ({
      customerUserId: 0,
      serviceIds: [],
      entityType: undefined,
      entityId: undefined,
      contractStartDate: "",
      contractEndDate: "",
      invoiceDueDayOfMonth: 1,
      renew: true,
      billingCycle: "MONTHLY",
      cancellationNoticePeriod: 30,
      additionalFormId: null,
      maintenanceRequestFees: [],
      paymentTerms: [],
      agreedPaymentAmountThb: undefined,
      ...additionalFormDefaultValues(null),
    }),
    [],
  );

  const initialFormValues = useMemo((): ServiceContractBaseFormValues => {
    const base = buildDefaults();
    if (presetServiceId != null) {
      base.serviceIds = [presetServiceId];
    }
    if (presetCustomerUserId != null) {
      base.customerUserId = presetCustomerUserId;
    }
    if (presetEntityType != null && presetEntityId != null) {
      base.entityType = presetEntityType;
      base.entityId = presetEntityId;
    }
    return base;
  }, [
    buildDefaults,
    presetServiceId,
    presetCustomerUserId,
    presetEntityType,
    presetEntityId,
  ]);

  const form = useForm<ServiceContractBaseFormValues>({
    defaultValues: initialFormValues,
    resolver: zodResolver(
      serviceContractBaseSchema,
    ) as unknown as Resolver<ServiceContractBaseFormValues>,
    mode: "onBlur",
  });

  const serviceIdsWatch = useWatch({ control: form.control, name: "serviceIds" }) ?? [];
  const billingCycleWatch = useWatch({ control: form.control, name: "billingCycle" });
  const entityIdWatch = useWatch({ control: form.control, name: "entityId" });

  useContractPaymentTermsPrefill({
    form,
    serviceIds: Array.isArray(serviceIdsWatch) ? serviceIdsWatch : [],
    paymentTermsTouchedRef,
    apis,
    onMismatchNote: setBillingCycleMismatch,
  });

  const {
    offers: serviceOfferDetails,
    isLoading: serviceOffersLoading,
  } = useSvoServiceOffersDetails(Array.isArray(serviceIdsWatch) ? serviceIdsWatch : [], apis);
  const serviceLabels = useMemo(() => {
    const labels: Record<number, string> = {};
    for (const o of serviceOfferDetails) {
      labels[o.id] = o.serviceName || `Service #${o.id}`;
    }
    for (const id of Array.isArray(serviceIdsWatch) ? serviceIdsWatch : []) {
      if (id > 0 && !labels[id]) {
        labels[id] = `Service #${id}`;
      }
    }
    return labels;
  }, [serviceIdsWatch, serviceOfferDetails]);

  const presetServiceApplied = useRef<number | null>(null);
  useEffect(() => {
    if (presetServiceId == null) {
      return;
    }
    if (presetServiceApplied.current === presetServiceId) {
      return;
    }
    presetServiceApplied.current = presetServiceId;
    form.setValue("serviceIds", [presetServiceId], { shouldDirty: false, shouldValidate: true });
  }, [presetServiceId, form]);

  const presetCustomerUserApplied = useRef<number | null>(null);
  useEffect(() => {
    if (presetCustomerUserId == null) {
      return;
    }
    if (presetCustomerUserApplied.current === presetCustomerUserId) {
      return;
    }
    presetCustomerUserApplied.current = presetCustomerUserId;
    form.setValue("customerUserId", presetCustomerUserId, {
      shouldDirty: false,
      shouldValidate: true,
    });
  }, [presetCustomerUserId, form]);

  const { control, handleSubmit, reset, setValue, trigger } = form;
  const maintenanceFeeFields = useWatch({
    control,
    name: "maintenanceRequestFees",
  }) ?? [];
  const additionalFormId = useWatch({ control, name: "additionalFormId" });
  const entityTypeWatch = useWatch({ control, name: "entityType" });
  const customerUserIdWatch = useWatch({ control, name: "customerUserId" });
  const prevEntityTypeRef = useRef(
    presetEntityType != null && presetEntityId != null
      ? presetEntityType
      : entityTypeWatch,
  );

  useEffect(() => {
    if (entityPrefillLocked) {
      return;
    }
    if (prevEntityTypeRef.current !== entityTypeWatch) {
      setValue("entityId", 0, { shouldValidate: true, shouldDirty: true });
      prevEntityTypeRef.current = entityTypeWatch;
    }
  }, [entityTypeWatch, setValue, entityPrefillLocked]);

  const propertyEntityKind: ServiceContractPropertyEntityType = isPropertyEntityType(
    entityTypeWatch,
  )
    ? entityTypeWatch
    : "PROJECT";

  const linkedUnitId =
    entityTypeWatch === "UNIT" &&
    typeof entityIdWatch === "number" &&
    entityIdWatch > 0
      ? entityIdWatch
      : entityPrefillLocked
        ? presetEntityId
        : null;
  const customerUserQ = useLilyUserById(
    typeof customerUserIdWatch === "number" && customerUserIdWatch > 0
      ? customerUserIdWatch
      : null,
  );
  const linkedUnitQ = usePrtyUnitDetail(linkedUnitId);
  const startDateWatch = useWatch({ control, name: "contractStartDate" });
  const endDateWatch = useWatch({ control, name: "contractEndDate" });
  const invoiceDueDayWatch = useWatch({ control, name: "invoiceDueDayOfMonth" });
  const cancellationNoticeWatch = useWatch({ control, name: "cancellationNoticePeriod" });
  const agreedPaymentAmountWatch = useWatch({ control, name: "agreedPaymentAmountThb" });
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
        services: serviceOfferDetails.map((o) => ({ id: o.id, serviceName: o.serviceName })),
        agreedPaymentAmountThb: parseAgreedPaymentAmountThb(agreedPaymentAmountWatch),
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
      serviceOfferDetails,
      agreedPaymentAmountWatch,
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

  const entityTypeSelectOptions = useMemo(
    () => [
      { value: "", label: "None (optional)" },
      ...SERVICE_CONTRACT_PROPERTY_ENTITY_TYPES.map((v) => ({
        value: v,
        label: PROPERTY_ENTITY_LABEL[v],
      })),
    ],
    [],
  );
  const appendMaintenanceFee = () => {
    const current = form.getValues("maintenanceRequestFees") ?? [];
    form.setValue(
      "maintenanceRequestFees",
      [
        ...current,
        {
          feeTypeId: 0,
          customerFeePercentage: 0,
          ownerFeePercentage: 100,
        },
      ],
      { shouldDirty: true, shouldValidate: true },
    );
  };
  const removeMaintenanceFee = (index: number) => {
    const current = form.getValues("maintenanceRequestFees") ?? [];
    form.setValue(
      "maintenanceRequestFees",
      current.filter((_, i) => i !== index),
      { shouldDirty: true, shouldValidate: true },
    );
  };
  const additionalFormIdNum =
    typeof additionalFormId === "number" && additionalFormId > 0
      ? additionalFormId
      : null;
  const frmQ = useFrmFormQuery(apis, additionalFormIdNum);
  const frmTemplate =
    additionalFormIdNum != null && frmQ.data?.id === additionalFormIdNum
      ? frmQ.data
      : null;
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
      if (appliedTemplateRevision != null) {
        setAppliedTemplateRevision(null);
      }
      return;
    }
    if (appliedTemplateRevision === templateRevision) {
      return;
    }
    const dyn = additionalFormDefaultValues(frmTemplate);
    const cur = form.getValues();
    reset(
      {
        ...cur,
        ...dyn,
      },
      { keepDirtyValues: false },
    );
    setAppliedTemplateRevision(templateRevision);
  }, [frmTemplate, templateRevision, appliedTemplateRevision, form, reset]);

  const renderableFrmTemplate =
    frmTemplate && appliedTemplateRevision === templateRevision ? frmTemplate : null;

  const totalSteps = 2;
  const hasAdditionalAnswersStep =
    additionalFormIdNum != null && renderableFrmTemplate != null;

  /** Template selected but details or prefills not ready for step 2 yet. */
  const step2TemplateLoading =
    additionalFormIdNum != null &&
    !frmQ.isError &&
    (frmQ.isLoading || frmQ.isFetching || Boolean(frmTemplate && !renderableFrmTemplate));

  useEffect(() => {
    document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
  }, [wizardStep]);

  const goNext = async () => {
    if (serviceOffersLoading) {
      showToast.error({
        title: "Still loading services",
        description: "Wait for catalog details to finish loading, then try again.",
      });
      return;
    }
    const valid = await form.trigger(STEP1_FIELD_NAMES, { shouldFocus: true });
    if (!valid) {
      showToast.error({
        title: "Review contract details",
        description: "Fix the highlighted fields before continuing.",
      });
      return;
    }
    const ids = Array.isArray(serviceIdsWatch) ? serviceIdsWatch : [];
    if (!validateAgreedPaymentForZeroCatalog(form, ids, serviceOfferDetails)) {
      showToast.error({
        title: "Agreed payment required",
        description:
          "Selected services have a ฿0 catalog price. Enter an agreed payment amount for billing.",
      });
      return;
    }
    setWizardStep(2);
  };

  const submitContract = handleSubmit(
    async (values) => {
      if (serviceOffersLoading) {
        showToast.error({
          title: "Still loading services",
          description: "Wait for catalog details to finish loading, then try again.",
        });
        return;
      }
      if (
        !validateAgreedPaymentForZeroCatalog(
          form,
          values.serviceIds ?? [],
          serviceOfferDetails,
        )
      ) {
        showToast.error({
          title: "Agreed payment required",
          description:
            "Selected services have a ฿0 catalog price. Enter an agreed payment amount for billing.",
        });
        setWizardStep(1);
        return;
      }
      try {
        const aid = values.additionalFormId;
        const tmplForSubmission =
          typeof aid === "number" && aid > 0 && frmQ.data?.id === aid ? frmQ.data : null;
        const additionalFormValues = collectAdditionalFormValues(tmplForSubmission, values);
        await createMut.mutateAsync(
          toCreateContractBody(values, submittedByUserId, additionalFormValues),
        );
        showToast.success({ title: "Contract created" });
        navigate("/contracts", { replace: true });
      } catch (e) {
        showToast.error({
          title: "Could not create contract",
          description: e instanceof Error ? e.message : "Unknown error",
        });
      }
    },
    () => {
      showToast.error({
        title: "Check the form",
        description:
          "Ensure the optional additional-form answers are valid, or go back and fix contract details.",
      });
    },
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <PageHeader
        breadcrumbs={[
          { label: "Contracts & agreements", to: "/contracts" },
          { label: "New contract" },
        ]}
        title="New contract"
        description={
          holdingDepositFromPreset
            ? "Customer and unit are prefilled from the holding deposit agreement. Review terms, then continue."
            : "Create a Lily service contract in two steps: core terms first, then any template answers."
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
                Customer, services, billing, and contract dates, these fields will not be displayed in the contract PDF file.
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
                Choose an optional template, then answer its fields—or skip straight to creation. These answers will be displayed in the contract PDF file.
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
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
          }}
        >
          <div className={`grid gap-4 sm:grid-cols-2 ${wizardStep !== 1 ? "hidden" : ""}`}>
            <FormField
              control={form.control}
              name="serviceIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground">
                    Services <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <ServiceOffersMultiCombobox
                      value={Array.isArray(field.value) ? field.value : []}
                      onChange={(ids) => field.onChange(ids)}
                      invalid={Boolean(form.formState.errors.serviceIds)}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="customerUserId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground">
                    Customer user <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <LilyUserCombobox
                      value={
                        typeof field.value === "number" && field.value > 0
                          ? field.value
                          : null
                      }
                      onChange={(id) => field.onChange(id)}
                      invalid={Boolean(form.formState.errors.customerUserId)}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />
            <FormSelect
              form={form}
              name="billingCycle"
              label="Billing cycle"
              options={billingOptions}
              required
            />
            {billingCycleMismatch ? (
              <p className="text-xs text-amber-700 sm:col-span-2">{billingCycleMismatch}</p>
            ) : null}
            <ContractPaymentTermsSection
              form={form}
              billingCycle={billingCycleWatch ?? "MONTHLY"}
              serviceIds={Array.isArray(serviceIdsWatch) ? serviceIdsWatch : []}
              serviceLabels={serviceLabels}
              showPrefillBanner={!paymentTermsTouchedRef.current}
              onTermsEdited={() => {
                paymentTermsTouchedRef.current = true;
              }}
            />
            {entityPrefillLocked ? (
              <div className="sm:col-span-2 space-y-3">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-foreground">
                    Property unit <span className="text-destructive">*</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Linked from the holding deposit agreement — unit selection is fixed for this
                    contract.
                  </p>
                </div>
                <ContractSelectedUnitPanel unitId={presetEntityId} />
              </div>
            ) : (
              <>
                <FormSelect
                  form={form}
                  name="entityType"
                  label="Contract entity type"
                  options={entityTypeSelectOptions}
                />
                {entityTypeWatch ? (
                  <FormField
                    control={form.control}
                    name="entityId"
                    render={({ field }) => (
                      <FormItem className="">
                        <FormLabel className="text-foreground">
                          {PROPERTY_ENTITY_LABEL[propertyEntityKind]}{" "}
                          <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <ContractEntityCombobox
                            entityKind={propertyEntityKind}
                            value={
                              typeof field.value === "number" && field.value > 0
                                ? field.value
                                : null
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
                ) : (
                  <p className="text-sm text-muted-foreground sm:col-span-2">
                    Optionally link this contract to a project, building, floor, or unit.
                  </p>
                )}
                {entityTypeWatch === "UNIT" ? (
                  <ContractSelectedUnitPanel
                    unitId={typeof entityIdWatch === "number" ? entityIdWatch : null}
                    className="sm:col-span-2"
                  />
                ) : null}
              </>
            )}

            <FormTextInput
              form={form}
              name="contractStartDate"
              label="Start date"
              type="date"
              required
            />
            <FormTextInput
              form={form}
              name="contractEndDate"
              label="End date"
              type="date"
              required
            />
            {billingCycleWatch !== "CUSTOM" ? (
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
            ) : (
              <p className="text-muted-foreground text-sm sm:col-span-2">
                Custom billing uses payment milestones instead of a fixed day of the month.
              </p>
            )}
            <FormTextInput
              form={form}
              name="cancellationNoticePeriod"
              label="Cancellation notice (days)"
              type="number"
              inputMode="numeric"
              required
              min={0}
            />
            <FormMoneyInput
              form={form}
              name="agreedPaymentAmountThb"
              label="Agreed payment amount"
              allowEmpty
            />

            <div className="space-y-4 sm:col-span-2 rounded-xl border border-border bg-card p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-foreground">Maintenance request fees</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    For each maintenance category, choose the type and how costs split between
                    customer and owner (must total 100%).
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0 gap-1.5 self-start sm:self-auto"
                  onClick={appendMaintenanceFee}
                >
                  <Plus className="size-4" />
                  Add fee row
                </Button>
              </div>

              {maintenanceFeeFields.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-8 text-center">
                  <p className="text-sm text-foreground">No maintenance fee rows yet</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Add a row for each request type you bill on this contract (e.g. plumbing,
                    HVAC).
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="mt-4 gap-1.5"
                    onClick={appendMaintenanceFee}
                  >
                    <Plus className="size-4" />
                    Add maintenance fee
                  </Button>
                </div>
              ) : null}

              <div className="space-y-4">
                {maintenanceFeeFields.map((field, idx) => (
                  <div
                    key={idx}
                    className="space-y-4 rounded-lg border border-border bg-muted/20 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Fee row {idx + 1}
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1.5 text-destructive hover:text-destructive"
                        onClick={() => removeMaintenanceFee(idx)}
                      >
                        <Trash2 className="size-4" />
                        Remove
                      </Button>
                    </div>

                    <FormField
                      control={form.control}
                      name={`maintenanceRequestFees.${idx}.feeTypeId`}
                      render={({ field }) => (
                        <FormItem className="w-full min-w-0 space-y-2">
                          <FormLabel className="text-foreground">
                            Maintenance request type <span className="text-destructive">*</span>
                          </FormLabel>
                          <FormControl>
                            <div className="w-full min-w-0 max-w-full">
                              <MaintenanceRequestFeeTypeCombobox
                                apis={apis}
                                value={
                                  typeof field.value === "number" && field.value > 0
                                    ? field.value
                                    : null
                                }
                                onSelect={(row) => {
                                  form.setValue(
                                    `maintenanceRequestFees.${idx}.feeTypeId`,
                                    row.id,
                                    {
                                      shouldDirty: true,
                                      shouldTouch: true,
                                      shouldValidate: true,
                                    },
                                  );
                                  form.clearErrors(
                                    `maintenanceRequestFees.${idx}.feeTypeId`,
                                  );
                                }}
                              />
                            </div>
                          </FormControl>
                          <FormMessage className="text-xs" />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="min-w-0">
                        <FormTextInput
                          form={form}
                          name={`maintenanceRequestFees.${idx}.customerFeePercentage`}
                          label="Customer fee %"
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          required
                        />
                      </div>
                      <div className="min-w-0">
                        <FormTextInput
                          form={form}
                          name={`maintenanceRequestFees.${idx}.ownerFeePercentage`}
                          label="Owner fee %"
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          required
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={wizardStep !== 1 ? "hidden" : ""}>
            <FormCheckbox form={form} name="renew" label="Renewable contract" />
          </div>

          {wizardStep === 2 ? (
            <div className="space-y-4">
              <div className="border-border bg-muted/25 rounded-xl border p-4 sm:p-5">
                <p className="text-foreground text-sm font-medium">Template</p>
                <p className="text-muted-foreground mt-1 text-xs leading-snug">
                  Pick an optional Lily form template; answer fields appear below when the template loads.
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
                  form={form}
                  frmForm={renderableFrmTemplate}
                  title="Additional form"
                  description="These answers are saved with your contract when you create it. Type @ inside any rich-text field to insert a contract variable."
                  apis={apis}
                  mentionVariables={mentionVariables}
                />
              ) : (
                <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8">
                  <p className="text-foreground text-center text-sm font-medium">Almost there</p>
                  <p className="text-muted-foreground mx-auto mt-2 max-w-md text-center text-sm">
                    Pick a template above to show answer fields here, or create the contract with only core
                    details.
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
                    <Link to="/contracts">Cancel</Link>
                  </Button>
                </>
              ) : (
                <Button type="button" variant="outline" asChild>
                  <Link to="/contracts">Cancel</Link>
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
                      Create contract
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
