import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormSelect,
  type FormSelectOption,
  FormTextInput,
} from "@repo/ui";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { AppDialog, DialogActions } from "@property-management/components/AppDialog";
import {
  projectFormSchema,
  type ProjectFormValues,
} from "@property-management/features/projects/schemas/project-form.schema";
import { usePrtyCities } from "@property-management/shared/queries/prty-geo.query";
import {
  useCreatePrtyProject,
  useUpdatePrtyProject,
} from "@property-management/shared/queries/prty-project.query";
import type { PrtyProjectDto } from "@property-management/shared/types/prty-api.types";
import { formatStatusLabel } from "@property-management/components/StatusBadge";

export const PROJECT_FORM_ID = "prty-project-form";

const TIMEZONE_OPTIONS: FormSelectOption[] = [
  { value: "Asia/Bangkok", label: "Asia/Bangkok" },
  { value: "Asia/Singapore", label: "Asia/Singapore" },
  { value: "UTC", label: "UTC" },
];

const STATUS_OPTIONS: FormSelectOption[] = [
  { value: "ACTIVE", label: formatStatusLabel("ACTIVE") },
  { value: "MAINTENANCE", label: formatStatusLabel("MAINTENANCE") },
  { value: "CLOSED", label: formatStatusLabel("CLOSED") },
];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: PrtyProjectDto | null;
};

export function ProjectFormDialog({ open, onOpenChange, editing }: Props) {
  const cities = usePrtyCities({ enabled: open });
  const create = useCreatePrtyProject();
  const update = useUpdatePrtyProject();

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: {
      name: "",
      cityId: 0,
      timezone: "Asia/Bangkok",
      status: "ACTIVE",
    },
  });

  const cityOptions = useMemo((): FormSelectOption[] => {
    return (cities.data ?? [])
      .filter((c) => c.id != null)
      .map((c) => ({
        value: String(c.id),
        label: [c.name, c.countryName].filter(Boolean).join(", ") || `City ${c.id}`,
      }));
  }, [cities.data]);

  useEffect(() => {
    if (!open) return;
    if (editing && editing.id != null) {
      form.reset({
        name: editing.name ?? "",
        cityId: editing.cityId ?? 0,
        timezone: editing.timezone ?? "Asia/Bangkok",
        status: editing.status ?? "ACTIVE",
      });
      return;
    }
    const firstCityId = cities.data?.find((c) => c.id != null)?.id ?? 0;
    form.reset({
      name: "",
      cityId: firstCityId,
      timezone: "Asia/Bangkok",
      status: "ACTIVE",
    });
  }, [open, editing, cities.data, form]);

  const saving = create.isPending || update.isPending;

  async function onSubmit(values: ProjectFormValues) {
    if (editing?.id != null) {
      await update.mutateAsync({ id: editing.id, body: values });
    } else {
      await create.mutateAsync(values);
    }
    onOpenChange(false);
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit project" : "Add project"}
      description="Projects group buildings and related property data."
      footer={
        <DialogActions
          submitFormId={PROJECT_FORM_ID}
          onCancel={() => onOpenChange(false)}
          saveLabel={editing ? "Save changes" : "Create project"}
          saving={saving}
        />
      }
    >
      <Form {...form}>
        <form
          id={PROJECT_FORM_ID}
          className="space-y-4"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormTextInput
            form={form}
            name="name"
            label="Name"
            required
            placeholder="Project name"
          />
          <FormSelect
            form={form}
            name="cityId"
            label="City"
            required
            valueType="number"
            placeholder={cities.isPending ? "Loading cities…" : "Select city"}
            options={cityOptions}
            disabled={cities.isPending || cityOptions.length === 0}
          />
          <FormSelect
            form={form}
            name="timezone"
            label="Timezone"
            required
            options={TIMEZONE_OPTIONS}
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
