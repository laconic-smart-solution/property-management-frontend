import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormSelect, FormTextInput } from "@repo/ui";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { AppDialog, DialogActions } from "@property-management/components/AppDialog";
import {
  cityCreateFormSchema,
  type CityCreateFormValues,
} from "@property-management/features/cities/schemas/city-form.schema";
import { useCreatePrtyCity, usePrtyCountries } from "@property-management/shared/queries/prty-geo.query";

export const CITY_CREATE_FORM_ID = "prty-city-create-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after a city is created (e.g. select it in a parent filter). */
  onCreated?: (cityId: number) => void;
};

export function CityCreateDialog({ open, onOpenChange, onCreated }: Props) {
  const countries = usePrtyCountries({ enabled: open });
  const create = useCreatePrtyCity();

  const form = useForm<CityCreateFormValues>({
    resolver: zodResolver(cityCreateFormSchema),
    defaultValues: {
      countryId: 0,
      name: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    const first = countries.data?.find((c) => c.id != null)?.id ?? 0;
    form.reset({
      countryId: first,
      name: "",
    });
  }, [open, countries.data, form]);

  const countryOptions = useMemo(() => {
    return (countries.data ?? [])
      .filter((c) => c.id != null)
      .map((c) => ({
        value: String(c.id),
        label: c.name ?? `Country ${c.id}`,
      }));
  }, [countries.data]);

  async function onSubmit(values: CityCreateFormValues) {
    const created = await create.mutateAsync({
      countryId: values.countryId,
      name: values.name.trim(),
    });
    onOpenChange(false);
    if (created.id != null) onCreated?.(created.id);
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add city"
      description="Cities belong to a country (add countries from Properties → Countries if needed). You can assign projects to a city after it exists."
      footer={
        <DialogActions
          submitFormId={CITY_CREATE_FORM_ID}
          onCancel={() => onOpenChange(false)}
          saveLabel="Create city"
          saving={create.isPending}
        />
      }
    >
      <Form {...form}>
        <form
          id={CITY_CREATE_FORM_ID}
          className="grid gap-4"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormSelect
            form={form}
            name="countryId"
            label="Country"
            required
            valueType="number"
            placeholder={
              countries.isPending ? "Loading…" : "Select country"
            }
            options={countryOptions}
            disabled={countries.isPending || countryOptions.length === 0}
          />
          <FormTextInput
            form={form}
            name="name"
            label="City name"
            required
            placeholder="e.g. Bangkok"
          />
        </form>
      </Form>
    </AppDialog>
  );
}
