import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormTextInput } from "@repo/ui";
import { useForm } from "react-hook-form";
import { AppDialog, DialogActions } from "@property-management/components/AppDialog";
import {
  unitTypeCreateFormSchema,
  type UnitTypeCreateFormValues,
} from "@property-management/features/unit-types/schemas/unit-type-form.schema";
import { useCreatePrtyUnitType } from "@property-management/shared/queries/prty-unit-type.query";
import type { PrtyUnitTypeDto } from "@property-management/shared/types/prty-api.types";
import { useEffect } from "react";

export const UNIT_TYPE_CREATE_FORM_ID = "prty-unit-type-create-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (row: PrtyUnitTypeDto) => void;
};

export function UnitTypeCreateDialog({ open, onOpenChange, onCreated }: Props) {
  const create = useCreatePrtyUnitType();

  const form = useForm<UnitTypeCreateFormValues>({
    resolver: zodResolver(unitTypeCreateFormSchema),
    defaultValues: { type: "", color: "#6366f1" },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({ type: "", color: "#6366f1" });
  }, [open, form]);

  async function onSubmit(values: UnitTypeCreateFormValues) {
    const row = await create.mutateAsync({
      type: values.type.trim(),
      color: values.color.trim(),
    });
    onOpenChange(false);
    if (row.id != null) onCreated?.(row);
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add unit type"
      description="Unit types classify spaces on the floor plan. Name and color are shown in the editor and saved with each unit."
      footer={
        <DialogActions
          submitFormId={UNIT_TYPE_CREATE_FORM_ID}
          onCancel={() => onOpenChange(false)}
          saveLabel="Create"
          saving={create.isPending}
        />
      }
    >
      <Form {...form}>
        <form
          id={UNIT_TYPE_CREATE_FORM_ID}
          className="grid gap-4 items-start"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormTextInput
            form={form}
            name="type"
            label="Name"
            required
            placeholder="e.g. Hot desk"
          />
          <FormTextInput
            form={form}
            name="color"
            label="Color (hex)"
            required
            placeholder="#6366F1"
          />
        </form>
      </Form>
    </AppDialog>
  );
}
