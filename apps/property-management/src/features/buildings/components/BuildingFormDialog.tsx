import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormSelect,
  FormTextInput,
} from "@repo/ui";
import { useEffect } from "react";
import { useForm, type Resolver, type UseFormReturn } from "react-hook-form";
import { AppDialog, DialogActions } from "@property-management/components/AppDialog";
import {
  buildingFormSchema,
  type BuildingFormValues,
} from "@property-management/features/buildings/schemas/building-form.schema";
import type { z } from "zod";
import {
  useCreatePrtyBuilding,
  useUpdatePrtyBuilding,
} from "@property-management/shared/queries/prty-building.query";
import type { PrtyBuildingDto } from "@property-management/shared/types/prty-api.types";
import { BuildingStatus } from "@property-management/types/erd";

export const BUILDING_FORM_ID = "prty-building-form";

const STATUS_OPTIONS = Object.values(BuildingStatus).map((s) => ({
  value: s,
  label: s,
}));

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: number;
  editing: PrtyBuildingDto | null;
};

export function BuildingFormDialog({ open, onOpenChange, projectId, editing }: Props) {
  const create = useCreatePrtyBuilding();
  const update = useUpdatePrtyBuilding();

  const form = useForm<
    z.input<typeof buildingFormSchema>,
    unknown,
    BuildingFormValues
  >({
    resolver: zodResolver(buildingFormSchema) as Resolver<
      z.input<typeof buildingFormSchema>,
      unknown,
      BuildingFormValues
    >,
    defaultValues: {
      code: "",
      name: "",
      addressLine1: "",
      addressLine2: "",
      totalFloors: "1",
      totalAreaSqm: "1000",
      status: "ACTIVE",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editing && editing.id != null) {
      form.reset({
        code: editing.code ?? "",
        name: editing.name ?? "",
        addressLine1: editing.addressLine1 ?? "",
        addressLine2: editing.addressLine2 ?? "",
        totalFloors: String(editing.totalFloors ?? 1),
        totalAreaSqm: String(editing.totalAreaSqm ?? 0),
        status: editing.status ?? "ACTIVE",
      });
      return;
    }
    form.reset({
      code: "",
      name: "",
      addressLine1: "",
      addressLine2: "",
      totalFloors: "1",
      totalAreaSqm: "1000",
      status: "ACTIVE",
    });
  }, [open, editing, form]);

  const saving = create.isPending || update.isPending;

  const formForFields = form as unknown as UseFormReturn<
    z.input<typeof buildingFormSchema>
  >;

  async function onSubmit(values: BuildingFormValues) {
    const body = {
      code: values.code.trim(),
      name: values.name.trim(),
      addressLine1: values.addressLine1.trim(),
      addressLine2: values.addressLine2?.trim() || undefined,
      totalFloors: values.totalFloors,
      totalAreaSqm: values.totalAreaSqm,
      status: values.status,
    };
    if (editing?.id != null) {
      await update.mutateAsync({
        id: editing.id,
        body: {
          projectId: editing.projectId ?? projectId,
          ...body,
        },
      });
    } else {
      await create.mutateAsync({
        projectId,
        ...body,
      });
    }
    onOpenChange(false);
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit building" : "Add building"}
      footer={
        <DialogActions
          submitFormId={BUILDING_FORM_ID}
          onCancel={() => onOpenChange(false)}
          saveLabel={editing ? "Save changes" : "Add building"}
          saving={saving}
        />
      }
    >
      <Form {...formForFields}>
        <form
          id={BUILDING_FORM_ID}
          className="grid gap-4"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormTextInput form={formForFields} name="code" label="Code" required />
          <FormTextInput form={formForFields} name="name" label="Name" required />
          <FormTextInput
            form={formForFields}
            name="addressLine1"
            label="Address line 1"
            required
          />
          <FormTextInput form={formForFields} name="addressLine2" label="Address line 2" />
          <FormTextInput
            form={formForFields}
            name="totalFloors"
            label="Total floors"
            required
            type="number"
          />
          <FormTextInput
            form={formForFields}
            name="totalAreaSqm"
            label="Total area (sqm)"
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
