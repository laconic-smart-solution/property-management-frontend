import {
  additionalFormDefaultValues,
  createContractApis,
  DynamicAdditionalFormSection,
  serviceContractBaseSchema,
  SERVICE_CONTRACT_BILLING_CYCLES,
  SERVICE_CONTRACT_PROPERTY_ENTITY_TYPES,
  useCreateServiceContractMutation,
  useFrmFormQuery,
  useFrmFormsQuery,
  type ServiceContractBaseFormValues,
  type ServiceContractCreateBody,
  type ServiceContractPropertyEntityType,
} from "@repo/contract";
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
  FormSelect,
  FormTextInput,
  showToast,
  useForm,
  zodResolver,
  type Resolver,
} from "@repo/ui";
import { Loader2 } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { useWatch } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@service-offer/components/PageHeader";
import { ContractEntityCombobox } from "@service-offer/features/contracts/ContractEntityCombobox";
import { LilyUserCombobox } from "@service-offer/features/contracts/LilyUserCombobox";

function billingCycleLabel(c: string): string {
  return c
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (x) => x.toUpperCase());
}

const PROPERTY_ENTITY_LABEL: Record<ServiceContractPropertyEntityType, string> =
  {
    PROJECT: "Project",
    BUILDING: "Building",
    FLOOR: "Floor",
    UNIT: "Unit",
  };

function isPropertyEntityType(
  s: unknown,
): s is ServiceContractPropertyEntityType {
  return s === "PROJECT" || s === "BUILDING" || s === "FLOOR" || s === "UNIT";
}

function toCreateContractBody(
  v: ServiceContractBaseFormValues,
  serviceOfferId: number,
  submittedByUserId?: number,
  additionalFormValues?: Array<{ inputId: number; value?: string | null }>,
): ServiceContractCreateBody {
  const hasEntity =
    v.entityType != null && v.entityId != null && v.entityId > 0;
  return {
    customerUserId: v.customerUserId,
    serviceId: serviceOfferId,
    ...(hasEntity ? { entityType: v.entityType, entityId: v.entityId } : {}),
    contractStartDate: v.contractStartDate,
    contractEndDate: v.contractEndDate,
    invoiceDueDate: v.invoiceDueDate,
    renew: v.renew,
    billingCycle: v.billingCycle,
    cancellationNoticePeriod: v.cancellationNoticePeriod,
    additionalFormId: v.additionalFormId ?? null,
    submittedByUserId,
    additionalFormValues,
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

function parseServiceOfferId(param: string | undefined): number | undefined {
  if (param == null || param === "") return undefined;
  const n = Number(param);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return n;
}

export function ServiceOfferContractCreatePage() {
  const navigate = useNavigate();
  const { serviceId: serviceIdParam } = useParams<{ serviceId: string }>();
  const serviceOfferId = parseServiceOfferId(serviceIdParam);

  const apis = useMemo(() => createContractApis(), []);
  const formsQ = useFrmFormsQuery(apis);
  const createMut = useCreateServiceContractMutation(apis);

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
      serviceId: serviceOfferId ?? 0,
      entityType: undefined,
      entityId: undefined,
      contractStartDate: "",
      contractEndDate: "",
      invoiceDueDate: "",
      renew: true,
      billingCycle: "MONTHLY",
      cancellationNoticePeriod: 30,
      additionalFormId: null,
      ...additionalFormDefaultValues(null),
    }),
    [],
  );

  const form = useForm<ServiceContractBaseFormValues>({
    defaultValues: buildDefaults(),
    resolver: zodResolver(
      serviceContractBaseSchema,
    ) as unknown as Resolver<ServiceContractBaseFormValues>,
    mode: "onBlur",
  });

  const { control, handleSubmit, reset, setValue } = form;
  const additionalFormId = useWatch({ control, name: "additionalFormId" });
  const entityTypeWatch = useWatch({ control, name: "entityType" });
  const prevEntityTypeRef = useRef(entityTypeWatch);

  useEffect(() => {
    if (prevEntityTypeRef.current !== entityTypeWatch) {
      setValue("entityId", 0, { shouldValidate: true, shouldDirty: true });
      prevEntityTypeRef.current = entityTypeWatch;
    }
  }, [entityTypeWatch, setValue]);

  const propertyEntityKind: ServiceContractPropertyEntityType =
    isPropertyEntityType(entityTypeWatch) ? entityTypeWatch : "PROJECT";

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

  const lastMergedFrmId = useRef<number | null>(null);
  useEffect(() => {
    if (!frmTemplate?.id) {
      lastMergedFrmId.current = null;
      return;
    }
    const fid = frmTemplate.id;
    if (lastMergedFrmId.current === fid) return;
    lastMergedFrmId.current = fid;
    const dyn = additionalFormDefaultValues(frmTemplate);
    const cur = form.getValues();
    reset(
      {
        ...cur,
        ...dyn,
      },
      { keepDirtyValues: false },
    );
  }, [frmTemplate, form, reset]);

  const onCreate = handleSubmit(
    async (values) => {
      if (serviceOfferId === undefined) {
        showToast.error({ title: "Invalid service id" });
        return;
      }
      try {
        const additionalFormValues = collectAdditionalFormValues(frmTemplate, values);
        await createMut.mutateAsync(
          toCreateContractBody(
            values,
            serviceOfferId,
            submittedByUserId,
            additionalFormValues,
          ),
        );
        showToast.success({ title: "Contract created" });
        navigate(`/service-offer/${serviceOfferId}`, { replace: true });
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
        description: "Select a customer user and ensure dates are filled.",
      });
    },
  );

  if (serviceOfferId === undefined) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <ErrorState
          variant="muted"
          title="Invalid service id"
          description="Check the URL or return to the service list."
        >
          <Link
            to="/service-offer"
            className="text-sm font-medium text-primary hover:underline"
          >
            Back to service offers
          </Link>
        </ErrorState>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <PageHeader
        breadcrumbs={[
          { label: "Service offers", to: "/service-offer" },
          { label: "Service", to: `/service-offer/${serviceOfferId}` },
          { label: "New contract" },
        ]}
        title="New contract"
        description={
          <>
            Creates a Lily service contract linked to a{" "}
            <strong className="font-medium">property entity</strong> (project,
            building, floor, or unit) via paginated search. Service context:{" "}
            <span className="font-mono">#{serviceOfferId}</span>. Additional
            form answers stay local until the API accepts them.
          </>
        }
      />

      <Form {...form}>
        <form className="space-y-4" onSubmit={(e) => void onCreate(e)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="serviceId"
              render={({ field }) => (
                <input type="hidden" value={field.value ?? serviceOfferId} readOnly />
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
                        onChange={(id) => field.onChange(id)}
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
            <FormTextInput
              form={form}
              name="invoiceDueDate"
              label="Payment due date"
              type="date"
              required
            />
            <FormTextInput
              form={form}
              name="cancellationNoticePeriod"
              label="Cancellation notice (days)"
              type="number"
              inputMode="numeric"
              required
              min={0}
            />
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

          {formsQ.isError ? (
            <p className="text-xs text-destructive">
              Could not load form templates. Additional form list may be empty.
            </p>
          ) : null}

          <DynamicAdditionalFormSection
            form={form}
            frmForm={frmTemplate}
            title="Additional form (preview)"
            description="Answers are collected locally; only contract metadata is submitted to the API today."
          />

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={createMut.isPending}>
              {createMut.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  Creating…
                </>
              ) : (
                "Create contract"
              )}
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link to={`/service-offer/${serviceOfferId}`}>Cancel</Link>
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
