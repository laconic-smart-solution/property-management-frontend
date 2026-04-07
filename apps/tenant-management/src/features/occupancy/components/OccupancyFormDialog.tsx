import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormSelect,
  type FormSelectOption,
  FormTextInput,
} from "@repo/ui";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { AppDialog, DialogActions } from "@tenant-management/components/AppDialog";
import {
  occupancyFormSchema,
  type OccupancyFormValues,
} from "@tenant-management/features/occupancy/schemas/occupancy-form.schema";
import { useCreateTnntOccupancy } from "@tenant-management/shared/queries/tnnt-occupancy.query";

export const OCCUPANCY_FORM_ID = "tnnt-occupancy-form";

const OCCUPANCY_TYPE_OPTIONS: FormSelectOption[] = [
  { value: "LEASE", label: "Lease" },
  { value: "RESERVATION", label: "Reservation" },
];

const STATUS_OPTIONS: FormSelectOption[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "ENDED", label: "Ended" },
  { value: "CANCELLED", label: "Cancelled" },
];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerId: number;
};

export function OccupancyFormDialog({ open, onOpenChange, customerId }: Props) {
  const create = useCreateTnntOccupancy();

  const form = useForm<OccupancyFormValues>({
    resolver: zodResolver(occupancyFormSchema),
    defaultValues: {
      unitId: 0,
      contractId: undefined,
      occupancyType: "LEASE",
      moveInDate: "",
      moveOutDate: "",
      status: "ACTIVE",
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      unitId: 0,
      contractId: undefined,
      occupancyType: "LEASE",
      moveInDate: "",
      moveOutDate: "",
      status: "ACTIVE",
    });
  }, [open, form]);

  async function onSubmit(values: OccupancyFormValues) {
    await create.mutateAsync({
      customerId,
      unitId: values.unitId,
      contractId: values.contractId,
      occupancyType: values.occupancyType,
      moveInDate: values.moveInDate,
      moveOutDate: values.moveOutDate || undefined,
      status: values.status,
    });
    onOpenChange(false);
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add occupancy"
      description="Link this tenant to a unit via a lease or reservation."
      footer={
        <DialogActions
          submitFormId={OCCUPANCY_FORM_ID}
          onCancel={() => onOpenChange(false)}
          saveLabel="Add occupancy"
          saving={create.isPending}
        />
      }
    >
      <Form {...form}>
        <form
          id={OCCUPANCY_FORM_ID}
          className="space-y-4"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormTextInput
            form={form}
            name="unitId"
            label="Unit ID"
            required
            placeholder="Unit numeric ID"
            type="number"
          />
          <FormTextInput
            form={form}
            name="contractId"
            label="Contract ID"
            placeholder="Contract numeric ID (optional)"
            type="number"
          />
          <FormSelect
            form={form}
            name="occupancyType"
            label="Occupancy Type"
            required
            options={OCCUPANCY_TYPE_OPTIONS}
          />
          <FormTextInput
            form={form}
            name="moveInDate"
            label="Move-in Date"
            required
            type="date"
          />
          <FormTextInput
            form={form}
            name="moveOutDate"
            label="Move-out Date"
            type="date"
          />
          <FormSelect
            form={form}
            name="status"
            label="Status"
            required
            options={STATUS_OPTIONS}
          />
        </form>
      </Form>
    </AppDialog>
  );
}
