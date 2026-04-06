import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormSelect, FormTextInput } from "@repo/ui";
import { useEffect } from "react";
import { useForm, type Resolver, type UseFormReturn } from "react-hook-form";
import { AppDialog, DialogActions } from "@property-management/components/AppDialog";
import {
  floorFormSchema,
  type FloorFormValues,
} from "@property-management/features/floors/schemas/floor-form.schema";
import type { z } from "zod";
import {
  useCreatePrtyFloor,
  useUpdatePrtyFloor,
} from "@property-management/shared/queries/prty-floor.query";
import type { PrtyFloorDto } from "@property-management/shared/types/prty-api.types";
import { FloorStatus } from "@property-management/types/erd";

export const FLOOR_FORM_ID = "prty-floor-form";

const STATUS_OPTIONS = Object.values(FloorStatus).map((s) => ({
  value: s,
  label: s,
}));

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  buildingId: number;
  editing: PrtyFloorDto | null;
};

export function FloorFormDialog({ open, onOpenChange, buildingId, editing }: Props) {
  const create = useCreatePrtyFloor();
  const update = useUpdatePrtyFloor();

  const form = useForm<z.input<typeof floorFormSchema>, unknown, FloorFormValues>({
    resolver: zodResolver(floorFormSchema) as Resolver<
      z.input<typeof floorFormSchema>,
      unknown,
      FloorFormValues
    >,
    defaultValues: {
      floorNumber: "1",
      displayName: "",
      totalAreaSqm: "500",
      width: "40",
      length: "30",
      status: "ACTIVE",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editing && editing.id != null) {
      form.reset({
        floorNumber: String(editing.floorNumber ?? 0),
        displayName: editing.displayName ?? "",
        totalAreaSqm: String(editing.totalAreaSqm ?? 0),
        width: String(editing.width ?? 40),
        length: String(editing.length ?? 30),
        status: editing.status ?? "ACTIVE",
      });
      return;
    }
    form.reset({
      floorNumber: "1",
      displayName: "",
      totalAreaSqm: "500",
      width: "40",
      length: "30",
      status: "ACTIVE",
    });
  }, [open, editing, form]);

  const saving = create.isPending || update.isPending;

  const formForFields = form as unknown as UseFormReturn<z.input<typeof floorFormSchema>>;

  async function onSubmit(values: FloorFormValues) {
    const body = {
      floorNumber: values.floorNumber,
      displayName: values.displayName.trim(),
      totalAreaSqm: values.totalAreaSqm,
      width: values.width,
      length: values.length,
      status: values.status,
    };
    if (editing?.id != null) {
      await update.mutateAsync({
        id: editing.id,
        body: {
          buildingId: editing.buildingId ?? buildingId,
          ...body,
        },
      });
    } else {
      await create.mutateAsync({
        buildingId,
        ...body,
      });
    }
    onOpenChange(false);
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit floor" : "Add floor"}
      footer={
        <DialogActions
          submitFormId={FLOOR_FORM_ID}
          onCancel={() => onOpenChange(false)}
          saveLabel={editing ? "Save changes" : "Add floor"}
          saving={saving}
        />
      }
    >
      <Form {...formForFields}>
        <form
          id={FLOOR_FORM_ID}
          className="grid gap-4"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormTextInput
            form={formForFields}
            name="floorNumber"
            label="Floor number"
            required
            type="number"
          />
          <FormTextInput
            form={formForFields}
            name="displayName"
            label="Display name"
            required
          />
          <FormTextInput
            form={formForFields}
            name="totalAreaSqm"
            label="Total area (sqm)"
            required
            type="number"
          />
          <FormTextInput
            form={formForFields}
            name="width"
            label="Floor plan width (m)"
            required
            type="number"
          />
          <FormTextInput
            form={formForFields}
            name="length"
            label="Floor plan length (m)"
            required
            type="number"
          />
          <FormSelect
            form={formForFields}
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
