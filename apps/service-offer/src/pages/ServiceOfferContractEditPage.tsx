import {
  additionalFormDefaultValues,
  buildContractMentionVariables,
  createContractApis,
  DynamicAdditionalFormSection,
  getFrmFormRevisionKey,
  MaintenanceRequestFeeTypeCombobox,
  ContractPaymentTermsSection,
  ContractTermDateFields,
  inferServiceContractTermMonths,
  isServiceContractTermMonths,
  serviceContractBaseSchema,
  SERVICE_CONTRACT_BILLING_CYCLES,
  useContractPaymentTermsPrefill,
  useSvoServiceOffersDetails,
  SERVICE_CONTRACT_PROPERTY_ENTITY_TYPES,
  useFrmFormQuery,
  useFrmFormsQuery,
  useServiceContractQuery,
  useUpdateContractAdditionalFormMutation,
  useUpdateServiceContractMutation,
  parseAgreedPaymentAmountThb,
  validateAgreedPaymentForZeroCatalog,
  type ServiceContractBaseFormValues,
  type ServiceContractPropertyEntityType,
  type ServiceContractUpdateBody,
} from "@repo/contract";
import { normalizeRichTextLayoutHtml } from "@repo/ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import {
  Button,
  ErrorState,
  Form,
  FormCheckbox,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormMoneyInput,
  FormSelect,
  FormTextInput,
  Skeleton,
  showToast,
  useForm,
  zodResolver,
  type Resolver,
} from "@repo/ui";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useWatch } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@service-offer/components/PageHeader";
import { ContractEntityCombobox } from "@service-offer/features/contracts/ContractEntityCombobox";
import { ContractSelectedUnitPanel } from "@service-offer/features/contracts/ContractSelectedUnitPanel";
import { LilyUserCombobox } from "@service-offer/features/contracts/LilyUserCombobox";
import { ServiceOffersMultiCombobox } from "@service-offer/features/contracts/ServiceOffersMultiCombobox";
import { useLilyUserById } from "@service-offer/shared/queries/lily-users.query";
import { usePrtyUnitDetail } from "@service-offer/shared/queries/prty-unit-detail.query";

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

function parseId(param: string | undefined): number | undefined {
  if (param == null || param === "") return undefined;
  const n = Number(param);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return n;
}

function parsePositiveEntityId(raw: unknown): number | undefined {
  if (raw == null || raw === "") return undefined;
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return Math.trunc(n);
}

function normalizePropertyEntityType(
  raw: string | null | undefined,
): ServiceContractPropertyEntityType | undefined {
  const upper = raw?.trim().toUpperCase();
  return isPropertyEntityType(upper) ? upper : undefined;
}

function dayFromLegacyInvoiceDueDate(iso: string | null | undefined): number | undefined {
  if (iso == null || typeof iso !== "string") return undefined;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return undefined;
  const d = Number(m[3]);
  return Number.isFinite(d) && d >= 1 && d <= 31 ? d : undefined;
}

function toSubmissionValue(raw: unknown): string | null {
  if (raw == null) {
    return null;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.length === 0) return null;
    if (/<img\b/i.test(trimmed)) {
      return normalizeRichTextLayoutHtml(trimmed);
    }
    return trimmed;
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
    rows.push({ inputId: input.id, value: toSubmissionValue(rawValue) });
  }
  return rows;
}

function toUpdateContractBody(
  v: ServiceContractBaseFormValues,
  submittedByUserId?: number,
  additionalFormValues?: Array<{ inputId: number; value?: string | null }>,
): ServiceContractUpdateBody {
  const hasEntity =
    v.entityType != null && v.entityId != null && v.entityId > 0;
  const ids = v.serviceIds ?? [];
  const agreed = parseAgreedPaymentAmountThb(v.agreedPaymentAmountThb);
  return {
    customerUserId: v.customerUserId,
    serviceIds: ids,
    ...(ids.length > 0 ? { serviceId: ids[0] } : {}),
    ...(hasEntity ? { entityType: v.entityType, entityId: v.entityId } : {}),
    contractStartDate: v.contractStartDate,
    contractEndDate: v.contractEndDate,
    contractTermMonths: v.contractTermMonths,
    ...(v.billingCycle !== "CUSTOM"
      ? {
          invoiceDueDayOfMonth: Number(v.invoiceDueDayOfMonth),
          billingDayOfMonth: Number(v.billingDayOfMonth),
        }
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
    ...(parseAgreedPaymentAmountThb(v.securityDepositThb) != null
      ? { securityDepositThb: parseAgreedPaymentAmountThb(v.securityDepositThb) }
      : {}),
  };
}

export type ServiceOfferContractEditPageProps = {
  /** When set (e.g. list dialog), use instead of the route param. */
  contractId?: number;
  /** Hide shell navigation; use onCancel / onSuccess instead of leaving the page. */
  embedded?: boolean;
  onCancel?: () => void;
  onSuccess?: (contractId: number) => void;
};

export function ServiceOfferContractEditPage({
  contractId: contractIdProp,
  embedded = false,
  onCancel,
  onSuccess,
}: ServiceOfferContractEditPageProps = {}) {
  const navigate = useNavigate();
  const { serviceId: serviceIdParam, contractId: contractIdParam } = useParams<{
    serviceId?: string;
    contractId: string;
  }>();
  const serviceOfferId = parseId(serviceIdParam);
  const contractId = contractIdProp ?? parseId(contractIdParam);

  const apis = useMemo(() => createContractApis(), []);
  const formsQ = useFrmFormsQuery(apis);
  const contractQ = useServiceContractQuery(apis, contractId);
  const updateMut = useUpdateServiceContractMutation(apis);
  const updateAdditionalFormMut = useUpdateContractAdditionalFormMutation(apis);
  const submittedByUserId = useMemo(() => {
    const userId = readSessionFromCookies()?.user?.id;
    return typeof userId === "number" && userId > 0 ? userId : undefined;
  }, []);

  const buildDefaults = useMemo(
    () => (): ServiceContractBaseFormValues => ({
      customerUserId: 0,
      serviceIds: serviceOfferId != null ? [serviceOfferId] : [],
      entityType: undefined,
      entityId: undefined,
      contractStartDate: "",
      contractTermMonths: 12,
      contractEndDate: "",
      invoiceDueDayOfMonth: 1,
      billingDayOfMonth: 1,
      renew: true,
      billingCycle: "MONTHLY",
      cancellationNoticePeriod: 30,
      additionalFormId: null,
      maintenanceRequestFees: [],
      paymentTerms: [],
      agreedPaymentAmountThb: undefined,
      securityDepositThb: undefined,
      ...additionalFormDefaultValues(null),
    }),
    [serviceOfferId],
  );

  const paymentTermsTouchedRef = useRef(false);
  const [billingCycleMismatch, setBillingCycleMismatch] = useState<string | null>(null);

  const form = useForm<ServiceContractBaseFormValues>({
    defaultValues: buildDefaults(),
    resolver: zodResolver(
      serviceContractBaseSchema,
    ) as unknown as Resolver<ServiceContractBaseFormValues>,
    mode: "onBlur",
  });

  const { control, handleSubmit, reset, setValue } = form;
  const maintenanceFeeFields = useWatch({
    control,
    name: "maintenanceRequestFees",
  }) ?? [];
  const additionalFormId = useWatch({ control, name: "additionalFormId" });
  const serviceIdsWatch = useWatch({ control, name: "serviceIds" }) ?? [];
  const billingCycleWatch = useWatch({ control, name: "billingCycle" });
  const entityTypeWatch = useWatch({ control, name: "entityType" });
  const entityIdWatch = useWatch({ control, name: "entityId" });
  const customerUserIdWatch = useWatch({ control, name: "customerUserId" });
  const startDateWatch = useWatch({ control, name: "contractStartDate" });
  const endDateWatch = useWatch({ control, name: "contractEndDate" });
  const invoiceDueDayWatch = useWatch({ control, name: "invoiceDueDayOfMonth" });
  const cancellationNoticeWatch = useWatch({ control, name: "cancellationNoticePeriod" });
  const agreedPaymentAmountWatch = useWatch({ control, name: "agreedPaymentAmountThb" });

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
  const prevEntityTypeRef = useRef(entityTypeWatch);
  const skipEntityIdResetRef = useRef(false);

  useEffect(() => {
    if (prevEntityTypeRef.current !== entityTypeWatch) {
      if (skipEntityIdResetRef.current) {
        skipEntityIdResetRef.current = false;
        prevEntityTypeRef.current = entityTypeWatch;
        return;
      }
      setValue("entityId", 0, { shouldValidate: true, shouldDirty: true });
      prevEntityTypeRef.current = entityTypeWatch;
    }
  }, [entityTypeWatch, setValue]);

  const propertyEntityKind: ServiceContractPropertyEntityType =
    isPropertyEntityType(entityTypeWatch) ? entityTypeWatch : "PROJECT";

  const linkedUnitId =
    entityTypeWatch === "UNIT" && typeof entityIdWatch === "number" && entityIdWatch > 0
      ? entityIdWatch
      : null;
  const customerUserQ = useLilyUserById(
    typeof customerUserIdWatch === "number" && customerUserIdWatch > 0
      ? customerUserIdWatch
      : null,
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
        services: serviceOfferDetails.map((o) => ({ id: o.id, serviceName: o.serviceName })),
        agreedPaymentAmountThb: parseAgreedPaymentAmountThb(agreedPaymentAmountWatch),
        billingCycle: billingCycleWatch,
        contractStartDate: typeof startDateWatch === "string" ? startDateWatch : null,
        contractEndDate: typeof endDateWatch === "string" ? endDateWatch : null,
        invoiceDueDayOfMonth:
          typeof invoiceDueDayWatch === "number" ? invoiceDueDayWatch : null,
        cancellationNoticePeriod:
          typeof cancellationNoticeWatch === "number" ? cancellationNoticeWatch : null,
        contractId: contractId ?? null,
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
      contractId,
      entityTypeWatch,
      linkedUnitQ.data,
    ],
  );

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
  const appendMaintenanceFee = () => {
    const current = form.getValues("maintenanceRequestFees") ?? [];
    form.setValue("maintenanceRequestFees", [
      ...current,
      {
        feeTypeId: 0,
        customerFeePercentage: 0,
        ownerFeePercentage: 100,
      },
    ], { shouldDirty: true, shouldValidate: true });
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
    typeof additionalFormId === "number" && additionalFormId > 0 ? additionalFormId : null;
  const frmQ = useFrmFormQuery(apis, additionalFormIdNum);
  const frmTemplate =
    additionalFormIdNum != null && frmQ.data?.id === additionalFormIdNum ? frmQ.data : null;

  const hydratedContractIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (!contractQ.data?.id || hydratedContractIdRef.current === contractQ.data.id) {
      return;
    }
    hydratedContractIdRef.current = contractQ.data.id;
    const parsedEntityId = parsePositiveEntityId(contractQ.data.entityId);
    const normalizedEntityType = normalizePropertyEntityType(contractQ.data.entityType);
    const hasLinkedProperty =
      normalizedEntityType != null && parsedEntityId != null;
    skipEntityIdResetRef.current = true;
    prevEntityTypeRef.current = normalizedEntityType;
    const dynamicDefaults = additionalFormDefaultValues(null);
    const dynamicFromSubmission = Object.fromEntries(
      (contractQ.data.additionalFormValues ?? [])
        .filter((row) => row.fieldName?.trim())
        .map((row) => [row.fieldName as string, row.valueText ?? ""]),
    );
    const apiIds = contractQ.data.serviceIds?.filter((x) => x > 0) ?? [];
    const resolvedServiceIds =
      apiIds.length > 0
        ? apiIds
        : contractQ.data.serviceId != null && contractQ.data.serviceId > 0
          ? [contractQ.data.serviceId]
          : serviceOfferId != null
            ? [serviceOfferId]
            : [];
    const maintenanceRequestFees = (contractQ.data.maintenanceRequestFees ?? [])
      .filter((row) => row.feeTypeId != null)
      .map((row) => ({
        feeTypeId: Number(row.feeTypeId),
        customerFeePercentage: Number(row.customerFeePercentage ?? 0),
        ownerFeePercentage: Number(row.ownerFeePercentage ?? 0),
      }));

    const resolvedTermMonths =
      contractQ.data.contractTermMonths != null &&
      isServiceContractTermMonths(contractQ.data.contractTermMonths)
        ? contractQ.data.contractTermMonths
        : inferServiceContractTermMonths(
            contractQ.data.contractStartDate,
            contractQ.data.contractEndDate,
          ) ?? 12;

    reset({
      ...buildDefaults(),
      ...dynamicDefaults,
      customerUserId: contractQ.data.customerUserId ?? 0,
      serviceIds: resolvedServiceIds,
      entityType: normalizedEntityType,
      entityId: parsedEntityId,
      contractStartDate: contractQ.data.contractStartDate ?? "",
      contractEndDate: contractQ.data.contractEndDate ?? "",
      contractTermMonths: resolvedTermMonths,
      invoiceDueDayOfMonth:
        contractQ.data.invoiceDueDayOfMonth ??
        dayFromLegacyInvoiceDueDate(contractQ.data.invoiceDueDate) ??
        1,
      billingDayOfMonth: contractQ.data.billingDayOfMonth ?? 1,
      renew: Boolean(contractQ.data.renew),
      billingCycle: (contractQ.data.billingCycle as ServiceContractBaseFormValues["billingCycle"]) ?? "MONTHLY",
      cancellationNoticePeriod: contractQ.data.cancellationNoticePeriod ?? 0,
      agreedPaymentAmountThb:
        contractQ.data.agreedPaymentAmountThb != null &&
        Number.isFinite(Number(contractQ.data.agreedPaymentAmountThb))
          ? Number(contractQ.data.agreedPaymentAmountThb)
          : undefined,
      securityDepositThb:
        contractQ.data.securityDepositThb != null &&
        Number.isFinite(Number(contractQ.data.securityDepositThb))
          ? Number(contractQ.data.securityDepositThb)
          : undefined,
      additionalFormId: contractQ.data.additionalFormId ?? null,
      maintenanceRequestFees,
      paymentTerms: (contractQ.data.paymentTerms ?? []).map((row) => ({
        serviceOfferId: row.serviceOfferId ?? undefined,
        deliverables: row.deliverables ?? "",
        paymentPercent: Number(row.paymentPercent ?? 0),
      })),
      ...dynamicFromSubmission,
    });
    paymentTermsTouchedRef.current = true;
    if (hasLinkedProperty) {
      void form.trigger(["entityType", "entityId"]);
    }
  }, [buildDefaults, contractQ.data, form, reset, serviceOfferId]);

  const lastMergedFrmKey = useRef<string | null>(null);
  useEffect(() => {
    if (!frmTemplate?.id) {
      lastMergedFrmKey.current = null;
      return;
    }
    const key = getFrmFormRevisionKey(frmTemplate);
    if (lastMergedFrmKey.current === key) return;
    lastMergedFrmKey.current = key;
    const dyn = additionalFormDefaultValues(frmTemplate);
    const cur = form.getValues();
    reset(
      {
        ...dyn,
        ...cur,
      },
      { keepDirtyValues: true },
    );
  }, [frmTemplate, form, reset]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash !== "#additional-form-answers") return;
    const el = document.getElementById("additional-form-answers");
    if (!el) return;
    const t = window.setTimeout(() => {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);
    return () => window.clearTimeout(t);
  }, [contractQ.isSuccess, frmTemplate]);

  const onSaveAdditionalFormOnly = async () => {
    if (contractId == null) {
      showToast.error({ title: "Invalid route" });
      return;
    }
    const values = form.getValues();
    const formId = values.additionalFormId;
    if (formId == null || formId <= 0) {
      showToast.error({
        title: "No additional form template",
        description: "Select a template above before saving answers.",
      });
      return;
    }
    try {
      const rows = collectAdditionalFormValues(frmTemplate, values);
      await updateAdditionalFormMut.mutateAsync({
        id: contractId,
        body: {
          additionalFormId: formId,
          submittedByUserId,
          additionalFormValues: rows,
        },
      });
      showToast.success({ title: "Additional form saved" });
      if (embedded) onSuccess?.(contractId);
      else navigate(`/contracts/${contractId}`, { replace: true });
    } catch (e) {
      showToast.error({
        title: "Could not save additional form",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    }
  };

  const onUpdate = handleSubmit(
    async (values) => {
      if (contractId == null) {
        showToast.error({ title: "Invalid route" });
        return;
      }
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
        return;
      }
      try {
        const rows = collectAdditionalFormValues(frmTemplate, values);
        await updateMut.mutateAsync({
          id: contractId,
          body: toUpdateContractBody(values, submittedByUserId, rows),
        });
        showToast.success({ title: "Contract updated" });
        if (embedded) onSuccess?.(contractId);
        else navigate(`/contracts/${contractId}`, { replace: true });
      } catch (e) {
        showToast.error({
          title: "Could not update contract",
          description: e instanceof Error ? e.message : "Unknown error",
        });
      }
    },
    () => {
      showToast.error({
        title: "Check the form",
        description: "Please complete required fields before updating.",
      });
    },
  );

  if (contractId == null) {
    return (
      <div className={embedded ? "mx-auto max-w-3xl" : "mx-auto max-w-3xl p-4 sm:p-6"}>
        <ErrorState
          variant="muted"
          title="Invalid contract link"
          description="Missing contract id."
        >
          {embedded && onCancel ? (
            <Button type="button" variant="outline" size="sm" onClick={onCancel}>
              Close
            </Button>
          ) : null}
        </ErrorState>
      </div>
    );
  }

  if (contractQ.isLoading) {
    return (
      <div className={embedded ? "mx-auto max-w-3xl space-y-3" : "mx-auto max-w-3xl space-y-3 p-4 sm:p-6"}>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (contractQ.isError || !contractQ.data) {
    return (
      <div className={embedded ? "mx-auto max-w-3xl" : "mx-auto max-w-3xl p-4 sm:p-6"}>
        <ErrorState
          variant="muted"
          title="Could not load contract"
          description={contractQ.error instanceof Error ? contractQ.error.message : "Unknown error."}
        >
          <Button variant="outline" size="sm" onClick={() => void contractQ.refetch()}>
            Retry
          </Button>
        </ErrorState>
      </div>
    );
  }

  return (
    <div className={embedded ? "mx-auto max-w-3xl space-y-6" : "mx-auto max-w-3xl space-y-6 p-4 sm:p-6"}>
      {!embedded ? (
        <PageHeader
          breadcrumbs={[
            { label: "Contracts & agreements", to: "/contracts" },
            { label: `Contract #${contractId}`, to: `/contracts/${contractId}` },
            { label: "Edit" },
          ]}
          title={`Edit contract #${contractId}`}
          description="Update contract details and additional form answers."
        />
      ) : null}

      <Form {...form}>
        <form className="space-y-4" onSubmit={(e) => void onUpdate(e)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="serviceIds"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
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
                      value={typeof field.value === "number" && field.value > 0 ? field.value : null}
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
              showPrefillBanner={false}
              onTermsEdited={() => {
                paymentTermsTouchedRef.current = true;
              }}
            />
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
                  <FormItem>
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
                          void form.trigger("entityId");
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
                Optionally link this contract to a project, building, floor, or
                unit for bookings and maintenance scoped to that property.
              </p>
            )}
            {entityTypeWatch === "UNIT" ? (
              <ContractSelectedUnitPanel
                unitId={typeof entityIdWatch === "number" ? entityIdWatch : null}
                className="sm:col-span-2"
              />
            ) : null}
            <ContractTermDateFields form={form} />
            {billingCycleWatch !== "CUSTOM" ? (
              <>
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
                <FormTextInput
                  form={form}
                  name="billingDayOfMonth"
                  label="Billing day (of month)"
                  type="number"
                  inputMode="numeric"
                  required
                  min={1}
                  max={31}
                  placeholder="e.g. 1"
                />
              </>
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
              required
            />
            <FormMoneyInput
              form={form}
              name="securityDepositThb"
              label="Security deposit"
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

          <FormCheckbox form={form} name="renew" label="Renewable contract" />

          <div id="additional-form-answers" className="scroll-mt-24">
            <DynamicAdditionalFormSection
              form={form}
              frmForm={frmTemplate}
              title="Additional form answers"
              description="Save answers only with the button below, or save the whole contract at the bottom. Type @ inside any rich-text field to insert a contract variable."
              apis={apis}
              contractIdForPdfPreview={contractId ?? null}
              mentionVariables={mentionVariables}
            />
            {additionalFormId != null && additionalFormId > 0 ? (
              <div className="mt-3">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={updateAdditionalFormMut.isPending || !frmTemplate}
                  onClick={() => void onSaveAdditionalFormOnly()}
                >
                  {updateAdditionalFormMut.isPending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                      Saving answers…
                    </>
                  ) : (
                    "Save additional form answers"
                  )}
                </Button>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={updateMut.isPending}>
              {updateMut.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  Updating…
                </>
              ) : (
                "Save changes"
              )}
            </Button>
            {embedded ? (
              <Button type="button" variant="outline" onClick={() => onCancel?.()}>
                Cancel
              </Button>
            ) : (
              <Button type="button" variant="outline" asChild>
                <Link to={`/contracts/${contractId}`}>Cancel</Link>
              </Button>
            )}
          </div>
        </form>
      </Form>
    </div>
  );
}
