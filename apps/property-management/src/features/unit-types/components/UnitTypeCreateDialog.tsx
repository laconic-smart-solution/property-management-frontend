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
import { HexColorPicker } from "react-colorful";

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

  const colorValue = form.watch("color") || "#6366f1";

  function normalizeHexColor(raw: string): string {
    const v = raw.trim();
    if (!v) return "#";
    return v.startsWith("#") ? v : `#${v}`;
  }

  async function onSubmit(values: UnitTypeCreateFormValues) {
    const row = await create.mutateAsync({
      type: values.type.trim(),
      color: normalizeHexColor(values.color).toLowerCase(),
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
          <div className="grid gap-2">
            <label className="text-sm font-medium text-stone-700">Color</label>
            <div className="rounded-md border border-stone-200 bg-white p-3">
              <HexColorPicker
                color={/^#([0-9a-fA-F]{6})$/.test(colorValue) ? colorValue : "#6366f1"}
                onChange={(next) => {
                  form.setValue("color", next, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }}
                className="!w-full"
              />
              <div className="mt-3 inline-flex items-center gap-2 rounded border border-stone-200 bg-stone-50 px-2 py-1 text-xs text-stone-700">
                <span
                  className="inline-block size-3 rounded-sm border border-stone-300"
                  style={{ backgroundColor: colorValue }}
                />
                {colorValue.toUpperCase()}
              </div>
            </div>
          </div>
        </form>
      </Form>
    </AppDialog>
  );
}
