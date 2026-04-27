import {
  additionalFormDefaultValues,
  contractQueryKeys,
  createContractApis,
  DynamicAdditionalFormSection,
  serviceContractBaseSchema,
  SERVICE_CONTRACT_BILLING_CYCLES,
  useCreateServiceContractMutation,
  useFrmFormQuery,
  useFrmFormsQuery,
  useServiceContractsQuery,
  type ServiceContractBaseFormValues,
  type ServiceContractCreateBody,
  type ServiceContractDto,
} from "@repo/contract";
import {
  Button,
  Form,
  FormCheckbox,
  FormSelect,
  FormTextInput,
  showToast,
  useForm,
  zodResolver,
  type Resolver,
} from "@repo/ui";
import { useQueryClient } from "@tanstack/react-query";
import { FileText, Loader2, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { useWatch } from "react-hook-form";

function billingCycleLabel(c: string): string {
  return c.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (x) => x.toUpperCase());
}

function toCreateContractBody(v: ServiceContractBaseFormValues): ServiceContractCreateBody {
  return {
    customerUserId: v.customerUserId,
    entityType: v.entityType,
    entityId: v.entityId,
    contractStartDate: v.contractStartDate,
    contractEndDate: v.contractEndDate,
    renew: v.renew,
    billingCycle: v.billingCycle,
    cancellationNoticePeriod: v.cancellationNoticePeriod,
    additionalFormId: v.additionalFormId ?? null,
  };
}

function contractMatchesServiceOffer(c: ServiceContractDto, serviceOfferId: number): boolean {
  return c.entityType === "SERVICE_OFFER" && c.entityId === serviceOfferId;
}

export function ServiceOfferContractTab({ serviceOfferId }: { serviceOfferId: number }) {
  const apis = useMemo(() => createContractApis(), []);
  const qc = useQueryClient();
  const contractsQ = useServiceContractsQuery(apis);
  const formsQ = useFrmFormsQuery(apis);
  const createMut = useCreateServiceContractMutation(apis);

  const mine = useMemo(
    () =>
      (contractsQ.data ?? []).filter((c) => contractMatchesServiceOffer(c, serviceOfferId)),
    [contractsQ.data, serviceOfferId],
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

  const buildDefaults = useMemo(
    () =>
      (): ServiceContractBaseFormValues => ({
        customerUserId: 0,
        entityType: "SERVICE_OFFER",
        entityId: serviceOfferId,
        contractStartDate: "",
        contractEndDate: "",
        renew: true,
        billingCycle: "MONTHLY",
        cancellationNoticePeriod: 30,
        additionalFormId: null,
        ...additionalFormDefaultValues(null),
      }),
    [serviceOfferId],
  );

  const form = useForm<ServiceContractBaseFormValues>({
    defaultValues: buildDefaults(),
    resolver: zodResolver(
      serviceContractBaseSchema,
    ) as unknown as Resolver<ServiceContractBaseFormValues>,
    mode: "onBlur",
  });

  const { control, handleSubmit, reset } = form;
  const additionalFormId = useWatch({ control, name: "additionalFormId" });
  const additionalFormIdNum =
    typeof additionalFormId === "number" && additionalFormId > 0 ? additionalFormId : null;
  const frmQ = useFrmFormQuery(apis, additionalFormIdNum);
  const frmTemplate =
    additionalFormIdNum != null && frmQ.data?.id === additionalFormIdNum ? frmQ.data : null;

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
      try {
        await createMut.mutateAsync(toCreateContractBody(values));
        void qc.invalidateQueries({ queryKey: contractQueryKeys.serviceContracts() });
        showToast.success({ title: "Contract created" });
        reset(buildDefaults());
        lastMergedFrmId.current = null;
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
        description: "Customer user id must be a positive number and dates are required.",
      });
    },
  );

  return (
    <div className="space-y-8">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">Contracts for this service</h3>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={contractsQ.isFetching}
            onClick={() => void contractsQ.refetch()}
          >
            <RefreshCw
              className={`size-3.5 ${contractsQ.isFetching ? "animate-spin" : ""}`}
              aria-hidden
            />
            Refresh
          </Button>
        </div>

        {contractsQ.isLoading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Loading contracts…
          </p>
        ) : contractsQ.isError ? (
          <p className="text-sm text-destructive">
            Could not load contracts.{" "}
            <button
              type="button"
              className="font-medium underline"
              onClick={() => void contractsQ.refetch()}
            >
              Try again
            </button>
          </p>
        ) : mine.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-6 text-sm text-muted-foreground">
            No service contracts linked to this offer yet. Create one below.
          </p>
        ) : (
          <ul className="space-y-3">
            {mine.map((c) => (
              <li
                key={c.id}
                className="rounded-lg border border-border bg-background px-4 py-3 text-sm shadow-sm"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-xs text-muted-foreground">#{c.id}</span>
                  <span className="text-xs text-muted-foreground">
                    Customer user {c.customerUserId}
                  </span>
                </div>
                <dl className="mt-2 grid gap-1 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">Period</dt>
                    <dd className="text-foreground">
                      {c.contractStartDate} → {c.contractEndDate}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      Billing
                    </dt>
                    <dd className="text-foreground">{c.billingCycle}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">Renew</dt>
                    <dd className="text-foreground">{c.renew ? "Yes" : "No"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      Notice (days)
                    </dt>
                    <dd className="text-foreground">{c.cancellationNoticePeriod}</dd>
                  </div>
                  {c.additionalFormId != null ? (
                    <div className="sm:col-span-2">
                      <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                        Additional form template
                      </dt>
                      <dd className="flex items-center gap-1.5 font-medium text-foreground">
                        <FileText className="size-3.5 text-muted-foreground" aria-hidden />
                        Form #{c.additionalFormId}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-border pt-6">
        <h3 className="mb-1 text-sm font-semibold text-foreground">New contract</h3>
        <p className="mb-4 text-xs text-muted-foreground">
          Creates a Lily service contract for <strong className="font-medium">SERVICE_OFFER</strong>{" "}
          <span className="font-mono">#{serviceOfferId}</span>. Dynamic fields are stored in the
          form for future API support; submit sends base contract fields only.
        </p>

        <Form {...form}>
          <form className="space-y-4" onSubmit={(e) => void onCreate(e)}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormTextInput
                form={form}
                name="customerUserId"
                label="Customer user id"
                type="number"
                inputMode="numeric"
                required
                min={1}
                placeholder="Lily / auth user id"
              />
              <FormSelect
                form={form}
                name="billingCycle"
                label="Billing cycle"
                options={billingOptions}
                required
              />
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
          </form>
        </Form>
      </div>
    </div>
  );
}
