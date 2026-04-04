import { zodResolver } from "@hookform/resolvers/zod";
import {
  Checkbox,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormSelect,
  FormTextInput,
} from "@repo/ui";
import { useEffect } from "react";
import { useForm, type Resolver, type UseFormReturn } from "react-hook-form";
import { AppDialog, DialogActions } from "@property-management/components/AppDialog";
import {
  unitFormSchema,
  type UnitFormValues,
} from "@property-management/features/units/schemas/unit-form.schema";
import type { z } from "zod";
import {
  useCreatePrtyUnit,
  useUpdatePrtyUnit,
} from "@property-management/shared/queries/prty-unit.query";
import type { PrtyUnitDto } from "@property-management/shared/types/prty-api.types";
import { UnitCategory, UnitStatus, UnitType } from "@property-management/types/erd";

export const UNIT_FORM_ID = "prty-unit-form";

const TYPE_OPTIONS = Object.values(UnitType).map((t) => ({
  value: t,
  label: t.replaceAll("_", " "),
}));

const CATEGORY_OPTIONS = Object.values(UnitCategory).map((c) => ({
  value: c,
  label: c,
}));

const STATUS_OPTIONS = Object.values(UnitStatus).map((s) => ({
  value: s,
  label: s,
}));

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  floorId: number;
  editing: PrtyUnitDto | null;
};

export function UnitFormDialog({ open, onOpenChange, floorId, editing }: Props) {
  const create = useCreatePrtyUnit();
  const update = useUpdatePrtyUnit();

  const form = useForm<z.input<typeof unitFormSchema>, unknown, UnitFormValues>({
    resolver: zodResolver(unitFormSchema) as Resolver<
      z.input<typeof unitFormSchema>,
      unknown,
      UnitFormValues
    >,
    defaultValues: {
      code: "",
      name: "",
      type: "HOT_DESK",
      category: "WORK",
      capacity: "1",
      totalAreaSqm: "10",
      reservable: true,
      bookable: true,
      needApproval: false,
      status: "AVAILABLE",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editing && editing.id != null) {
      form.reset({
        code: editing.code ?? "",
        name: editing.name ?? "",
        type: (editing.type as UnitFormValues["type"]) ?? "HOT_DESK",
        category: (editing.category as UnitFormValues["category"]) ?? "WORK",
        capacity: String(editing.capacity ?? 0),
        totalAreaSqm: String(editing.totalAreaSqm ?? 0),
        reservable: editing.reservable ?? false,
        bookable: editing.bookable ?? false,
        needApproval: editing.needApproval ?? false,
        status: (editing.status as UnitFormValues["status"]) ?? "AVAILABLE",
      });
      return;
    }
    form.reset({
      code: "",
      name: "",
      type: "HOT_DESK",
      category: "WORK",
      capacity: "1",
      totalAreaSqm: "10",
      reservable: true,
      bookable: true,
      needApproval: false,
      status: "AVAILABLE",
    });
  }, [open, editing, form]);

  const saving = create.isPending || update.isPending;

  const formForFields = form as unknown as UseFormReturn<z.input<typeof unitFormSchema>>;

  async function onSubmit(values: UnitFormValues) {
    const body = {
      code: values.code.trim(),
      name: values.name.trim(),
      type: values.type,
      category: values.category,
      capacity: values.capacity,
      totalAreaSqm: values.totalAreaSqm,
      reservable: values.reservable,
      bookable: values.bookable,
      needApproval: values.needApproval,
      status: values.status,
    };
    if (editing?.id != null) {
      await update.mutateAsync({
        id: editing.id,
        body: { floorId: editing.floorId ?? floorId, ...body },
      });
    } else {
      await create.mutateAsync({ floorId, ...body });
    }
    onOpenChange(false);
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit unit" : "Add unit"}
      footer={
        <DialogActions
          submitFormId={UNIT_FORM_ID}
          onCancel={() => onOpenChange(false)}
          saveLabel={editing ? "Save changes" : "Create unit"}
          saving={saving}
        />
      }
    >
      <Form {...formForFields}>
        <form
          id={UNIT_FORM_ID}
          className="grid gap-4"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormTextInput form={formForFields} name="code" label="Code" required />
          <FormTextInput form={formForFields} name="name" label="Name" required />
          <FormSelect
            form={formForFields}
            name="type"
            label="Type"
            required
            options={TYPE_OPTIONS}
          />
          <FormSelect
            form={formForFields}
            name="category"
            label="Category"
            required
            options={CATEGORY_OPTIONS}
          />
          <FormTextInput
            form={formForFields}
            name="capacity"
            label="Capacity"
            required
            type="number"
          />
          <FormTextInput
            form={formForFields}
            name="totalAreaSqm"
            label="Area (sqm)"
            required
            type="number"
          />
          <FormField
            control={formForFields.control}
            name="reservable"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center gap-2 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(v) => field.onChange(v === true)}
                  />
                </FormControl>
                <FormLabel className="font-normal">Reservable</FormLabel>
              </FormItem>
            )}
          />
          <FormField
            control={formForFields.control}
            name="bookable"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center gap-2 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(v) => field.onChange(v === true)}
                  />
                </FormControl>
                <FormLabel className="font-normal">Bookable</FormLabel>
              </FormItem>
            )}
          />
          <FormField
            control={formForFields.control}
            name="needApproval"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center gap-2 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(v) => field.onChange(v === true)}
                  />
                </FormControl>
                <FormLabel className="font-normal">Needs approval</FormLabel>
              </FormItem>
            )}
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
