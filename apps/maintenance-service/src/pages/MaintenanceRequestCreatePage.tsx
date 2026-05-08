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
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { usePermissionAuthorization } from "@repo/admin-access";
import { useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import { MaintenanceEntityCombobox } from "../components/MaintenanceEntityCombobox";
import type { MaintenanceTicketEntityType } from "../shared/maintenance.types";
import { MAINT_PERM } from "@maintenance-service/lib/maint-permission-codes";
import {
  fetchBookingsForUnit,
  filterActiveCustomerBookings,
  type CustomerBookingForUnitRow,
} from "../shared/services/customer-booking-admin.service";

const ENTITY_TYPES = ["PROJECT", "BUILDING", "FLOOR", "UNIT"] as const;

const schema = z.object({
  entityType: z.enum(ENTITY_TYPES),
  entityId: z.coerce.number().int().positive("Please choose an entity"),
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().min(1, "Description is required"),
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

  const form = useForm<FormValues>({
    defaultValues: {
      entityType: "PROJECT",
      entityId: 0,
      title: "",
      description: "",
    },
    resolver: zodResolver(schema) as unknown as Resolver<FormValues>,
    mode: "onBlur",
  });

  const entityType = form.watch("entityType");

  const performCreate = async (
    values: FormValues,
    options?: { notifyAffectedBookingIds?: number[] },
  ) => {
    await createTicket({
      entityType: values.entityType as MaintenanceTicketEntityType,
      entityId: values.entityId,
      title: values.title,
      description: values.description,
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
