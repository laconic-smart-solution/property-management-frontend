import { zodResolver } from "@hookform/resolvers/zod";
import { Button, EmptyState, Form, FormTextInput } from "@repo/ui";
import { Globe, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AppDialog, DialogActions } from "@property-management/components/AppDialog";
import { ConfirmAlertDialog } from "@property-management/components/ConfirmAlertDialog";
import {
  countryEditFormSchema,
  type CountryEditFormValues,
} from "@property-management/features/countries/schemas/country-form.schema";
import {
  useDeletePrtyCountry,
  usePrtyCountries,
  useUpdatePrtyCountry,
} from "@property-management/shared/queries/prty-geo.query";
import type { PrtyCountryDto } from "@property-management/shared/types/prty-api.types";

const COUNTRY_EDIT_FORM_ID = "prty-country-edit-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CountriesManageDialog({ open, onOpenChange }: Props) {
  const countriesQuery = usePrtyCountries({ enabled: open });
  const updateCountry = useUpdatePrtyCountry();
  const deleteCountry = useDeletePrtyCountry();
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [editing, setEditing] = useState<PrtyCountryDto | null>(null);

  const form = useForm<CountryEditFormValues>({
    resolver: zodResolver(countryEditFormSchema),
    defaultValues: { name: "" },
  });

  const countries = (countriesQuery.data ?? []).filter((c) => c.id != null);

  function openEdit(c: PrtyCountryDto) {
    setEditing(c);
    form.reset({ name: c.name ?? "" });
  }

  async function onSubmitEdit(values: CountryEditFormValues) {
    if (editing?.id == null) return;
    await updateCountry.mutateAsync({
      id: editing.id,
      body: { name: values.name.trim() },
    });
    setEditing(null);
    form.reset({ name: "" });
  }

  return (
    <>
      <AppDialog
        open={open}
        onOpenChange={(o) => {
          onOpenChange(o);
          if (!o) {
            setEditing(null);
            setPendingDeleteId(null);
          }
        }}
        title="Countries"
        description="Rename or remove countries. Deleting a country may fail if cities still reference it."
        footer={
          <div className="flex justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        }
      >
        <div className="max-h-[min(24rem,60vh)] overflow-y-auto rounded-md border border-stone-200">
          {countriesQuery.isPending ? (
            <p className="p-4 text-sm text-stone-500">Loading countries…</p>
          ) : countries.length === 0 ? (
            <EmptyState
              size="compact"
              icon={Globe}
              title="No countries yet"
              description="Add a country from the list page, then create cities under it."
              className="border-0 bg-transparent shadow-none"
            />
          ) : (
            <ul className="divide-y divide-stone-100">
              {countries.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                >
                  <p className="font-medium text-stone-900">{c.name}</p>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      aria-label={`Edit ${c.name}`}
                      onClick={() => openEdit(c)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      className="text-destructive hover:bg-destructive/10"
                      aria-label={`Delete ${c.name}`}
                      onClick={() => c.id != null && setPendingDeleteId(c.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </AppDialog>

      <AppDialog
        open={editing != null}
        onOpenChange={(o) => {
          if (!o) {
            setEditing(null);
            form.reset({ name: "" });
          }
        }}
        title="Edit country"
        description="Update the country name as shown across cities and filters."
        footer={
          <DialogActions
            submitFormId={COUNTRY_EDIT_FORM_ID}
            onCancel={() => {
              setEditing(null);
              form.reset({ name: "" });
            }}
            saveLabel="Save"
            saving={updateCountry.isPending}
          />
        }
      >
        <Form {...form}>
          <form
            id={COUNTRY_EDIT_FORM_ID}
            className="grid gap-4"
            onSubmit={(e) => void form.handleSubmit(onSubmitEdit)(e)}
          >
            <FormTextInput
              form={form}
              name="name"
              label="Country name"
              required
              placeholder="Country name"
            />
          </form>
        </Form>
      </AppDialog>

      <ConfirmAlertDialog
        open={pendingDeleteId != null}
        onOpenChange={(o) => !o && setPendingDeleteId(null)}
        title="Delete country?"
        description="This cannot be undone. Cities in this country must be removed first."
        confirmLabel="Delete"
        destructive
        pending={deleteCountry.isPending}
        onConfirm={async () => {
          if (pendingDeleteId == null) return;
          await deleteCountry.mutateAsync(pendingDeleteId);
        }}
      />
    </>
  );
}
