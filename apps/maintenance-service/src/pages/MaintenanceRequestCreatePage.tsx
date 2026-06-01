import { z } from "zod";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Form,
  FormCheckbox,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormSelect,
  FormTextarea,
  FormTextInput,
  showToast,
  useForm,
  zodResolver,
  type Resolver,
} from "@repo/ui";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { usePermissionAuthorization } from "@repo/admin-access";
import { useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import { MaintenanceEntityCombobox } from "../components/MaintenanceEntityCombobox";
import type { MaintenanceTicketEntityType } from "../shared/maintenance.types";
import { MAINT_PERM } from "../lib/maint-permission-codes";
import {
  fetchBookingsForUnit,
  filterActiveCustomerBookings,
  type CustomerBookingForUnitRow,
} from "../shared/services/customer-booking-admin.service";
import {
  fetchServiceContractById,
  fetchServiceContractsForEntity,
  type ServiceContractMaintenanceFeeRow,
  type ServiceContractRow,
} from "../shared/services/service-contract-admin.service";

const ENTITY_TYPES = ["PROJECT", "BUILDING", "FLOOR", "UNIT"] as const;

const schema = z.object({
  entityType: z.enum(ENTITY_TYPES),
  entityId: z.coerce.number().int().positive("Please choose an entity"),
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().min(1, "Description is required"),
  autoApprove: z.boolean(),
  billCustomerOnline: z.boolean(),
  contractId: z.number().optional(),
  feeTypeId: z.number().optional(),
  customerChargeThb: z.string(),
  totalMaintenanceThb: z.string(),
});

type FormValues = z.infer<typeof schema>;

export function MaintenanceRequestCreatePage() {
  const navigate = useNavigate();
  const { hasEveryPermission, isLoading: permLoading } =
    usePermissionAuthorization();
  const canCreateRequest =
    !permLoading &&
    hasEveryPermission([
      MAINT_PERM.viewInbox,
      MAINT_PERM.ticketList,
      MAINT_PERM.ticketCreate,
    ]);

  const { createTicket } = useMaintenanceTickets();
  const [bookingConfirmOpen, setBookingConfirmOpen] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState<FormValues | null>(null);
  const [blockingBookings, setBlockingBookings] = useState<CustomerBookingForUnitRow[]>([]);
  const [confirmCreatePending, setConfirmCreatePending] = useState(false);

  const [contractOptions, setContractOptions] = useState<ServiceContractRow[]>([]);
  const [contractsLoading, setContractsLoading] = useState(false);
  const [contractFees, setContractFees] = useState<ServiceContractMaintenanceFeeRow[]>([]);

  const form = useForm<FormValues>({
    defaultValues: {
      entityType: "PROJECT",
      entityId: 0,
      title: "",
      description: "",
      autoApprove: false,
      billCustomerOnline: true,
      contractId: undefined,
      feeTypeId: undefined,
      customerChargeThb: "",
      totalMaintenanceThb: "",
    },
    resolver: zodResolver(schema) as unknown as Resolver<FormValues>,
    mode: "onBlur",
  });

  const entityType = form.watch("entityType");
  const entityId = form.watch("entityId");
  const autoApprove = form.watch("autoApprove");
  const contractId = form.watch("contractId");

  useEffect(() => {
    if (!autoApprove) {
      form.setValue("contractId", undefined);
      form.setValue("feeTypeId", undefined);
      form.setValue("customerChargeThb", "");
      form.setValue("totalMaintenanceThb", "");
      form.setValue("billCustomerOnline", true);
    }
  }, [autoApprove, form]);

  useEffect(() => {
    if (!autoApprove || !entityId || entityId <= 0) {
      setContractOptions([]);
      return;
    }
    let cancelled = false;
    setContractsLoading(true);
    void fetchServiceContractsForEntity(entityType, entityId)
      .then((rows) => {
        if (!cancelled) setContractOptions(rows);
      })
      .catch(() => {
        if (!cancelled) setContractOptions([]);
      })
      .finally(() => {
        if (!cancelled) setContractsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [autoApprove, entityType, entityId]);

  useEffect(() => {
    if (!autoApprove || contractId == null || contractId <= 0) {
      setContractFees([]);
      form.setValue("feeTypeId", undefined);
      return;
    }
    let cancelled = false;
    void fetchServiceContractById(contractId)
      .then((ct) => {
        if (!cancelled) {
          form.setValue("feeTypeId", undefined);
          setContractFees(ct.maintenanceRequestFees ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          form.setValue("feeTypeId", undefined);
          setContractFees([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [autoApprove, contractId, form]);

  const contractSelectOptions = useMemo(
    () =>
      contractOptions.flatMap((c) =>
        typeof c.id === "number" && c.id > 0
          ? [
              {
                value: String(c.id),
                label: `Contract ${c.id} (${(c.entityType ?? "?").toString()} #${c.entityId ?? "—"})`,
              },
            ]
          : [],
      ),
    [contractOptions],
  );

  const feeTypeOptions = useMemo(
    () =>
      contractFees.flatMap((row) =>
        row.feeTypeId != null && row.feeTypeId > 0
          ? [
              {
                value: String(row.feeTypeId),
                label:
                  (row.feeTypeName?.trim() || `Fee #${row.feeTypeId}`) +
                  (row.customerFeePercentage != null
                    ? ` · ${row.customerFeePercentage}%`
                    : ""),
              },
            ]
          : [],
      ),
    [contractFees],
  );

  const validateBilling = (values: FormValues): boolean => {
    if (!values.autoApprove) return true;
    if (values.contractId == null || values.contractId <= 0) {
      showToast.error({
        title: "Service contract required",
        description: "Pick a lease/service contract for billing when auto-approving.",
      });
      return false;
    }
    const charge = Number(values.customerChargeThb);
    if (!Number.isFinite(charge) || charge <= 0) {
      showToast.error({
        title: "Customer charge required",
        description: "Enter a positive amount in THB for the tax invoice.",
      });
      return false;
    }
    const totalRaw = values.totalMaintenanceThb.trim();
    if (totalRaw !== "") {
      const totalJob = Number(totalRaw);
      if (!Number.isFinite(totalJob) || totalJob <= 0) {
        showToast.error({
          title: "Total maintenance",
          description: "Enter a positive total job cost in THB, or leave blank.",
        });
        return false;
      }
      if (totalJob < charge) {
        showToast.error({
          title: "Total must cover customer charge",
          description: "Total maintenance (THB) cannot be less than the customer charge.",
        });
        return false;
      }
    }
    if (contractFees.length > 0) {
      if (values.feeTypeId == null || values.feeTypeId <= 0) {
        showToast.error({
          title: "Maintenance fee type required",
          description: "Choose the fee type configured on this contract.",
        });
        return false;
      }
    }
    return true;
  };

  const buildCreatePayload = (values: FormValues) => {
    const base = {
      entityType: values.entityType as MaintenanceTicketEntityType,
      entityId: values.entityId,
      title: values.title,
      description: values.description,
    };
    if (!values.autoApprove) {
      return base;
    }
    const totalTrim = values.totalMaintenanceThb.trim();
    const totalJob =
      totalTrim !== "" && Number.isFinite(Number(totalTrim))
        ? Number(totalTrim)
        : undefined;
    return {
      ...base,
      autoApprove: true,
      billCustomerOnline: values.billCustomerOnline,
      contractId: values.contractId!,
      customerChargeThb: Number(values.customerChargeThb),
      ...(totalJob != null && totalJob > 0 ? { totalMaintenanceThb: totalJob } : {}),
      ...(contractFees.length > 0 && values.feeTypeId != null && values.feeTypeId > 0
        ? { feeTypeId: values.feeTypeId }
        : {}),
    };
  };

  const performCreate = async (
    values: FormValues,
    options?: { notifyAffectedBookingIds?: number[] },
  ) => {
    await createTicket({
      ...buildCreatePayload(values),
      ...(options?.notifyAffectedBookingIds != null &&
      options.notifyAffectedBookingIds.length > 0
        ? { notifyAffectedBookingIds: options.notifyAffectedBookingIds }
        : {}),
    });
    showToast.success({ title: "Maintenance request created" });
    navigate("/maintenance");
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (!validateBilling(values)) return;

      if (values.entityType !== "UNIT") {
        await performCreate(values);
        return;
      }

      let rows: CustomerBookingForUnitRow[];
      try {
        rows = await fetchBookingsForUnit(values.entityId);
      } catch (e) {
        showToast.error({
          title: "Could not check bookings for this unit",
          description: e instanceof Error ? e.message : "Unknown error",
        });
        return;
      }

      const active = filterActiveCustomerBookings(rows);
      if (active.length === 0) {
        await performCreate(values);
        return;
      }

      setPendingSubmit(values);
      setBlockingBookings(active);
      setBookingConfirmOpen(true);
    } catch (e) {
      showToast.error({
        title: "Could not create request",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    }
  });

  const onConfirmBookingWarning = async () => {
    if (pendingSubmit == null) return;
    setConfirmCreatePending(true);
    try {
      const notifyAffectedBookingIds = blockingBookings
        .map((b) => b.id)
        .filter((id): id is number => typeof id === "number" && id > 0);
      await performCreate(pendingSubmit, { notifyAffectedBookingIds });
      setBookingConfirmOpen(false);
      setPendingSubmit(null);
      setBlockingBookings([]);
    } catch (e) {
      showToast.error({
        title: "Could not create request",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setConfirmCreatePending(false);
    }
  };

  if (permLoading) {
    return (
      <p className="text-sm text-muted-foreground">Checking access…</p>
    );
  }

  if (!canCreateRequest) {
    return (
      <div className="mx-auto max-w-lg space-y-4 rounded-lg border border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Cannot create requests</p>
        <p className="mt-2 text-xs">
          You need View Maintenance Inbox, List Tickets, and Create Maintenance
          Request in Roles → Module &amp; permissions.
        </p>
        <Button asChild variant="outline">
          <Link to="/maintenance">Back to maintenance</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Admin request</p>
        <h2 className="text-2xl font-semibold">New maintenance request</h2>
        <p className="text-sm text-muted-foreground">
          Choose entity type and target entity before submitting the request.
        </p>
      </div>

      <Form {...form}>
        <form className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-6" onSubmit={(e) => void onSubmit(e)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormSelect
              form={form}
              name="entityType"
              label="Entity type"
              required
              options={ENTITY_TYPES.map((type) => ({ value: type, label: type[0] + type.slice(1).toLowerCase() }))}
            />

            <FormField
              control={form.control}
              name="entityId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {entityType[0] + entityType.slice(1).toLowerCase()} <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <MaintenanceEntityCombobox
                      entityType={entityType as MaintenanceTicketEntityType}
                      value={typeof field.value === "number" && field.value > 0 ? field.value : null}
                      onChange={(id) => field.onChange(id)}
                      invalid={Boolean(form.formState.errors.entityId)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormTextInput form={form} name="title" label="Title" required />
          </div>

          <FormTextarea form={form} name="description" label="Description" required rows={5} />

          <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-4">
            <p className="text-sm font-semibold text-foreground">Billing &amp; approval</p>
            <div className="space-y-3">
              <FormCheckbox
                form={form}
                name="autoApprove"
                label="Auto-approve and issue tax invoice now"
                description="Creates the ticket as approved under your account, runs invoice workflow, and skips the pending step."
              />
              {autoApprove ? (
                <>
                  <FormSelect
                    form={form}
                    name="contractId"
                    label="Service contract"
                    required
                    valueType="number"
                    disabled={contractsLoading || !entityId || entityId <= 0}
                    placeholder={
                      contractsLoading
                        ? "Loading contracts…"
                        : contractSelectOptions.length
                          ? "Select contract"
                          : "No contracts for this entity"
                    }
                    options={contractSelectOptions}
                  />
                  <FormTextInput
                    form={form}
                    name="customerChargeThb"
                    label="Customer charge (THB)"
                    required
                    inputMode="decimal"
                    placeholder="e.g. 1500"
                  />
                  <div className="space-y-1">
                    <FormTextInput
                      form={form}
                      name="totalMaintenanceThb"
                      label="Total maintenance work (THB, optional)"
                      inputMode="decimal"
                      placeholder="Same as charge if blank"
                    />
                    <p className="text-xs text-muted-foreground">
                      Full job cost if higher than customer charge; management share appears on the
                      invoice PDF.
                    </p>
                  </div>
                  {feeTypeOptions.length > 0 ? (
                    <FormSelect
                      form={form}
                      name="feeTypeId"
                      label="Maintenance fee type"
                      required
                      valueType="number"
                      options={feeTypeOptions}
                    />
                  ) : null}
                  <FormCheckbox
                    form={form}
                    name="billCustomerOnline"
                    label="Customer pays online (PayNi) and gets notified"
                    description="If off, the invoice is marked paid internally for admin workflow; line shows (CREATED_BY_ADMIN). No customer notification is sent."
                  />
                </>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              Create request
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link to="/maintenance">Cancel</Link>
            </Button>
          </div>
        </form>
      </Form>

      <AlertDialog
        open={bookingConfirmOpen}
        onOpenChange={(open) => {
          setBookingConfirmOpen(open);
          if (!open) {
            setPendingSubmit(null);
            setBlockingBookings([]);
          }
        }}
      >
        <AlertDialogContent className="max-h-[min(90vh,32rem)] overflow-y-auto sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Bookings on this unit</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>
                  This unit has active customer bookings. Creating maintenance may affect those
                  customers. Review the bookings below, then choose whether to continue.
                </p>
                <ul className="list-none space-y-2 rounded-md border border-border bg-muted/30 p-3 text-foreground">
                  {blockingBookings.map((b, i) => (
                    <li
                      key={b.id ?? `${b.bookingReference}-${i}`}
                      className="border-b border-border/60 pb-2 text-sm last:border-b-0 last:pb-0"
                    >
                      <div className="font-medium">
                        {(b.customerName ?? "").trim() || "Unknown customer"}
                      </div>
                      <div className="text-muted-foreground">
                        {(b.customerEmail ?? "").trim() || "—"}
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        Ref: {b.bookingReference ?? "—"} · Status: {b.status ?? "—"}
                        {b.bookingDate ? ` · Date: ${b.bookingDate}` : ""}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel type="button" disabled={confirmCreatePending}>
              Cancel
            </AlertDialogCancel>
            <Button
              type="button"
              disabled={confirmCreatePending}
              onClick={() => void onConfirmBookingWarning()}
            >
              {confirmCreatePending ? "Creating…" : "Create maintenance anyway"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
