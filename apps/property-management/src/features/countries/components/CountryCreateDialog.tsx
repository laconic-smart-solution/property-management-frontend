import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormTextInput } from "@repo/ui";
import { useForm } from "react-hook-form";
import { AppDialog, DialogActions } from "@property-management/components/AppDialog";
import {
  countryCreateFormSchema,
  type CountryCreateFormValues,
} from "@property-management/features/countries/schemas/country-form.schema";
import { useCreatePrtyCountry } from "@property-management/shared/queries/prty-geo.query";

export const COUNTRY_CREATE_FORM_ID = "prty-country-create-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CountryCreateDialog({ open, onOpenChange }: Props) {
  const create = useCreatePrtyCountry();

  const form = useForm<CountryCreateFormValues>({
    resolver: zodResolver(countryCreateFormSchema),
    defaultValues: { name: "" },
  });

  async function onSubmit(values: CountryCreateFormValues) {
    await create.mutateAsync({ name: values.name.trim() });
    onOpenChange(false);
    form.reset({ name: "" });
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) form.reset({ name: "" });
      }}
      title="Add country"
      description="Countries group cities. Add a country before creating cities under it."
      footer={
        <DialogActions
          submitFormId={COUNTRY_CREATE_FORM_ID}
          onCancel={() => onOpenChange(false)}
          saveLabel="Create country"
          saving={create.isPending}
        />
      }
    >
      <Form {...form}>
        <form
          id={COUNTRY_CREATE_FORM_ID}
          className="grid gap-4"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormTextInput
            form={form}
            name="name"
            label="Country name"
            required
            placeholder="e.g. Thailand"
          />
        </form>
      </Form>
    </AppDialog>
  );
}
