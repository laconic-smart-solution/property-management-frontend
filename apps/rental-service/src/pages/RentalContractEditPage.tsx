import {
  additionalFormDefaultValues,
  asContractApisForFrm,
  buildContractMentionVariables,
  ContractTermDateFields,
  createRentalContractApis,
  DynamicAdditionalFormSection,
  getFrmFormRevisionKey,
  inferServiceContractTermMonths,
  isServiceContractTermMonths,
  parseAgreedPaymentAmountThb,
  RENTAL_CONTRACT_BILLING_CYCLES,
  RENTAL_CONTRACT_PROPERTY_ENTITY_TYPES,
  rentalContractBaseSchema,
  useFrmFormQuery,
  useFrmFormsQuery,
  useRentalContractQuery,
  useUpdateRentalContractAdditionalFormMutation,
  useUpdateRentalContractMutation,
  type RentalContractBaseFormValues,
  type RentalContractPropertyEntityType,
  type RentalContractUpdateBody,
} from "@repo/rental-contract";
import { readSessionFromCookies } from "@repo/auth-shared";
import {
  Button,
  ErrorState,
  Form,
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
import { Loader2 } from "lucide-react";
import { MaintenanceRequestFeesSection } from "@rental-service/features/contracts/MaintenanceRequestFeesSection";
import { useEffect, useMemo, useRef, useState } from "react";
import { useWatch } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@rental-service/components/PageHeader";
import { ContractEntityCombobox } from "@rental-service/features/contracts/ContractEntityCombobox";
import { ContractSelectedUnitPanel } from "@rental-service/features/contracts/ContractSelectedUnitPanel";
import { LilyUserCombobox } from "@rental-service/features/contracts/LilyUserCombobox";
import { useLilyUserById } from "@rental-service/shared/queries/lily-users.query";
import { usePrtyUnitDetail } from "@rental-service/shared/queries/prty-unit-detail.query";

const PROPERTY_ENTITY_LABEL: Record<RentalContractPropertyEntityType, string> = {
  PROJECT: "Project",
  BUILDING: "Building",
  FLOOR: "Floor",
  UNIT: "Unit",
};

function parseId(param: string | undefined): number | undefined {
  if (!param) return undefined;
  const n = Number(param);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function isPropertyEntityType(s: unknown): s is RentalContractPropertyEntityType {
  return s === "PROJECT" || s === "BUILDING" || s === "FLOOR" || s === "UNIT";
}

function dayFromLegacyInvoiceDueDate(iso: string | null | undefined): number | undefined {
  if (!iso) return undefined;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return undefined;
  const d = Number(m[3]);
  return Number.isFinite(d) && d >= 1 && d <= 31 ? d : undefined;
}

function toSubmissionValue(raw: unknown): string | null {
  if (raw == null) return null;
  if (typeof raw === "string") {
    const t = raw.trim();
    return t.length > 0 ? t : null;
  }
  if (typeof raw === "number" || typeof raw === "boolean") return String(raw);
  if (Array.isArray(raw)) return raw.length > 0 ? raw.join(", ") : null;
  return JSON.stringify(raw);
}

function collectAdditionalFormValues(
  frmForm: { inputs?: Array<{ id?: number; fieldName: string }> } | null,
  values: RentalContractBaseFormValues,
) {
  if (!frmForm?.inputs?.length) return [];
  return frmForm.inputs
    .filter((input) => input.id != null)
    .map((input) => ({
      inputId: input.id!,
      value: toSubmissionValue((values as Record<string, unknown>)[input.fieldName]),
    }));
}

function toUpdateBody(
  v: RentalContractBaseFormValues,
  submittedByUserId?: number,
  additionalFormValues?: Array<{ inputId: number; value?: string | null }>,
): RentalContractUpdateBody {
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
  };
}

export function RentalContractEditPage() {
  const navigate = useNavigate();
  const { contractId: contractIdParam } = useParams<{ contractId: string }>();
  const contractId = parseId(contractIdParam);

  const apis = useMemo(() => createRentalContractApis(), []);
  const frmApis = useMemo(() => asContractApisForFrm(apis), [apis]);
  const contractQ = useRentalContractQuery(apis, contractId);
  const formsQ = useFrmFormsQuery(frmApis);
  const updateMut = useUpdateRentalContractMutation(apis);
  const updateFormMut = useUpdateRentalContractAdditionalFormMutation(apis);
  const seededRef = useRef(false);

  const form = useForm<RentalContractBaseFormValues>({
    defaultValues: {
      customerUserId: 0,
      entityType: "UNIT",
      entityId: 0,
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
    },
    resolver: zodResolver(rentalContractBaseSchema) as unknown as Resolver<RentalContractBaseFormValues>,
    mode: "onBlur",
  });

  const { control, handleSubmit, reset, setValue } = form;
  const entityTypeWatch = useWatch({ control, name: "entityType" });
  const entityIdWatch = useWatch({ control, name: "entityId" });
  const customerUserIdWatch = useWatch({ control, name: "customerUserId" });
  const additionalFormId = useWatch({ control, name: "additionalFormId" });
  const propertyEntityKind: RentalContractPropertyEntityType = isPropertyEntityType(entityTypeWatch)
    ? entityTypeWatch
    : "UNIT";

  const additionalFormIdNum =
    typeof additionalFormId === "number" && additionalFormId > 0 ? additionalFormId : null;
  const frmQ = useFrmFormQuery(frmApis, additionalFormIdNum);

  useEffect(() => {
    const c = contractQ.data;
    if (!c || seededRef.current) return;
    seededRef.current = true;
    const entityType = isPropertyEntityType(c.entityType?.toUpperCase()) ? c.entityType.toUpperCase() as RentalContractPropertyEntityType : "UNIT";
    const resolvedTermMonths =
      c.contractTermMonths != null && isServiceContractTermMonths(c.contractTermMonths)
        ? c.contractTermMonths
        : inferServiceContractTermMonths(c.contractStartDate, c.contractEndDate) ?? 12;
    reset({
      customerUserId: c.customerUserId,
      entityType,
      entityId: c.entityId ?? 0,
      contractStartDate: c.contractStartDate,
      contractEndDate: c.contractEndDate,
      contractTermMonths: resolvedTermMonths,
      invoiceDueDayOfMonth: c.invoiceDueDayOfMonth ?? dayFromLegacyInvoiceDueDate(c.invoiceDueDate) ?? 1,
      billingCycle: (RENTAL_CONTRACT_BILLING_CYCLES as readonly string[]).includes(String(c.billingCycle))
        ? (c.billingCycle as RentalContractBaseFormValues["billingCycle"])
        : "MONTHLY",
      cancellationNoticePeriod: c.cancellationNoticePeriod,
      additionalFormId: c.additionalFormId,
      agreedPaymentAmountThb: Number(c.agreedPaymentAmountThb ?? 0),
      securityDepositThb:
        c.securityDepositThb != null && Number.isFinite(Number(c.securityDepositThb))
          ? Number(c.securityDepositThb)
          : undefined,
      maintenanceRequestFees: (c.maintenanceRequestFees ?? []).map((row) => ({
        feeTypeId: Number(row.feeTypeId ?? 0),
        customerFeePercentage: Number(row.customerFeePercentage ?? 0),
        ownerFeePercentage: Number(row.ownerFeePercentage ?? 0),
      })),
      ...additionalFormDefaultValues(null),
    });
  }, [contractQ.data, reset]);

  const [appliedRevision, setAppliedRevision] = useState<string | null>(null);
  const frmTemplate = frmQ.data;
  const revision = frmTemplate ? getFrmFormRevisionKey(frmTemplate) : null;

  useEffect(() => {
    const c = contractQ.data;
    if (!frmTemplate || !c || revision == null || appliedRevision === revision) return;
    const dyn = additionalFormDefaultValues(frmTemplate);
    for (const val of c.additionalFormValues ?? []) {
      if (val.fieldName && val.valueText != null) {
        (dyn as Record<string, unknown>)[val.fieldName] = val.valueText;
      }
    }
    reset({ ...form.getValues(), ...dyn });
    setAppliedRevision(revision);
  }, [frmTemplate, revision, appliedRevision, contractQ.data, form, reset]);

  const customerUserQ = useLilyUserById(
    typeof customerUserIdWatch === "number" && customerUserIdWatch > 0 ? customerUserIdWatch : null,
  );
  const linkedUnitQ = usePrtyUnitDetail(
    entityTypeWatch === "UNIT" && typeof entityIdWatch === "number" && entityIdWatch > 0
      ? entityIdWatch
      : null,
  );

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
        agreedPaymentAmountThb: Number(form.getValues("agreedPaymentAmountThb")),
        billingCycle: form.getValues("billingCycle"),
        contractStartDate: form.getValues("contractStartDate"),
        contractEndDate: form.getValues("contractEndDate"),
        invoiceDueDayOfMonth: form.getValues("invoiceDueDayOfMonth"),
        cancellationNoticePeriod: form.getValues("cancellationNoticePeriod"),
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
    [customerUserQ.data, linkedUnitQ.data, entityTypeWatch, contractId, form],
  );

  const submittedByUserId = useMemo(() => {
    const userId = readSessionFromCookies()?.user?.id;
    return typeof userId === "number" && userId > 0 ? userId : undefined;
  }, []);

  const onSubmit = handleSubmit(async (values) => {
    if (contractId == null) return;
    try {
      const tmpl = additionalFormIdNum != null && frmQ.data?.id === additionalFormIdNum ? frmQ.data : null;
      const additionalFormValues = collectAdditionalFormValues(tmpl, values);
      const body = toUpdateBody(values, submittedByUserId, additionalFormValues);
      await updateMut.mutateAsync({ id: contractId, body });
      if (additionalFormIdNum != null && additionalFormValues.length > 0) {
        await updateFormMut.mutateAsync({
          id: contractId,
          body: {
            additionalFormId: additionalFormIdNum,
            submittedByUserId,
            additionalFormValues,
          },
        });
      }
      showToast.success({ title: "Rental contract updated" });
      navigate(`/rental-service/${contractId}`);
    } catch (e) {
      showToast.error({
        title: "Could not save",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    }
  });

  if (contractId == null) {
    return <ErrorState variant="muted" title="Invalid link" description="Missing contract id." />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <PageHeader
        breadcrumbs={[
          { label: "Rental service", to: "/rental-service" },
          { label: `#${contractId}`, to: `/rental-service/${contractId}` },
          { label: "Edit" },
        ]}
        title={`Edit rental contract #${contractId}`}
      />

      {contractQ.isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : contractQ.isError ? (
        <ErrorState variant="muted" title="Could not load contract" description={contractQ.error.message} />
      ) : (
        <Form {...form}>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => void onSubmit(e)}>
            <FormField
              control={control}
              name="customerUserId"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Customer user</FormLabel>
                  <FormControl>
                    <LilyUserCombobox
                      value={typeof field.value === "number" && field.value > 0 ? field.value : null}
                      onChange={(id) => field.onChange(id)}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />
            <FormSelect
              form={form}
              name="entityType"
              label="Entity type"
              options={RENTAL_CONTRACT_PROPERTY_ENTITY_TYPES.map((v) => ({
                value: v,
                label: PROPERTY_ENTITY_LABEL[v],
              }))}
              required
            />
            <FormField
              control={control}
              name="entityId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{PROPERTY_ENTITY_LABEL[propertyEntityKind]}</FormLabel>
                  <FormControl>
                    <ContractEntityCombobox
                      entityKind={propertyEntityKind}
                      value={typeof field.value === "number" && field.value > 0 ? field.value : null}
                      onChange={(id) => field.onChange(id)}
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
            <FormSelect
              form={form}
              name="billingCycle"
              label="Billing cycle"
              options={RENTAL_CONTRACT_BILLING_CYCLES.map((v) => ({ value: v, label: v.replaceAll("_", " ") }))}
              required
            />
            <FormTextInput
              form={form}
              name="invoiceDueDayOfMonth"
              label="Payment due day (of month)"
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={28}
              placeholder="e.g. 15"
            />
            <ContractTermDateFields form={form as never} />
            <FormTextInput form={form} name="cancellationNoticePeriod" label="Cancellation notice (days)" type="number" required min={0} />
            <FormMoneyInput form={form} name="agreedPaymentAmountThb" label="Agreed rent amount (THB)" required />
            <FormMoneyInput form={form} name="securityDepositThb" label="Security deposit (THB)" allowEmpty />

            <MaintenanceRequestFeesSection form={form} apis={apis} />

            <FormSelect
              form={form}
              name="additionalFormId"
              label="Additional form template"
              options={[
                { value: "", label: "None" },
                ...(formsQ.data ?? []).map((f) => ({ value: String(f.id), label: f.name })),
              ]}
            />

            {frmTemplate ? (
              <div id="additional-form-answers" className="sm:col-span-2">
                <DynamicAdditionalFormSection
                  form={form as never}
                  frmForm={frmTemplate}
                  title="Additional form"
                  apis={frmApis}
                  mentionVariables={mentionVariables}
                />
              </div>
            ) : null}

            <div className="flex gap-2 sm:col-span-2 border-t border-border pt-4">
              <Button type="button" variant="outline" asChild>
                <Link to={`/rental-service/${contractId}`}>Cancel</Link>
              </Button>
              <Button type="submit" disabled={updateMut.isPending}>
                {updateMut.isPending ? <Loader2 className="size-4 animate-spin" /> : "Save changes"}
              </Button>
            </div>
          </form>
        </Form>
      )}
    </div>
  );
}
