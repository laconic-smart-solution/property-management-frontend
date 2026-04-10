import { zodResolver } from "@hookform/resolvers/zod";
import { Button, EmptyState, Form, FormSelect, FormTextInput } from "@repo/ui";
import { MapPin, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AppDialog, DialogActions } from "@property-management/components/AppDialog";
import { ConfirmAlertDialog } from "@property-management/components/ConfirmAlertDialog";
import {
  cityEditFormSchema,
  type CityEditFormValues,
} from "@property-management/features/cities/schemas/city-form.schema";
import {
  useDeletePrtyCity,
  usePrtyCities,
  usePrtyCountries,
  useUpdatePrtyCity,
} from "@property-management/shared/queries/prty-geo.query";
import type { PrtyCityDto } from "@property-management/shared/types/prty-api.types";

const CITY_EDIT_FORM_ID = "prty-city-edit-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CitiesManageDialog({ open, onOpenChange }: Props) {
  const citiesQuery = usePrtyCities({ enabled: open });
  const countriesQuery = usePrtyCountries({ enabled: open });
  const updateCity = useUpdatePrtyCity();
  const deleteCity = useDeletePrtyCity();
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [editing, setEditing] = useState<PrtyCityDto | null>(null);

  const form = useForm<CityEditFormValues>({
    resolver: zodResolver(cityEditFormSchema),
    defaultValues: {
      countryId: 0,
      name: "",
    },
  });

  const cities = (citiesQuery.data ?? []).filter((c) => c.id != null);
  const countryOptions = (countriesQuery.data ?? [])
    .filter((c) => c.id != null)
    .map((c) => ({
      value: String(c.id),
      label: c.name ?? `Country ${c.id}`,
    }));

  function openEdit(city: PrtyCityDto) {
    setEditing(city);
    form.reset({
      countryId: city.countryId ?? 0,
      name: city.name ?? "",
    });
  }

  async function onSubmitEdit(values: CityEditFormValues) {
    if (editing?.id == null) return;
    await updateCity.mutateAsync({
      id: editing.id,
      body: {
        countryId: values.countryId,
        name: values.name.trim(),
      },
    });
    setEditing(null);
    form.reset({
      countryId: 0,
      name: "",
    });
  }

  return (
    <>
      <AppDialog
        open={open}
        onOpenChange={(o) => {
          onOpenChange(o);
          if (!o) {
            setPendingId(null);
            setEditing(null);
          }
        }}
        title="Cities"
        description="Rename or remove cities. Cities in use by projects may fail to delete."
        footer={
          <div className="flex justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        }
      >
        <div className="max-h-[min(24rem,60vh)] overflow-y-auto rounded-md border border-stone-200">
          {citiesQuery.isPending ? (
            <p className="p-4 text-sm text-stone-500">Loading cities…</p>
          ) : cities.length === 0 ? (
            <EmptyState
              size="compact"
              icon={MapPin}
              title="No cities yet"
              description="Add a city from the project filters when you create a project."
              className="border-0 bg-transparent shadow-none"
            />
          ) : (
            <ul className="divide-y divide-stone-100">
              {cities.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-stone-900">{c.name}</p>
                    <p className="text-xs text-stone-500">
                      {c.countryName ?? `Country #${c.countryId ?? "—"}`}
                    </p>
                  </div>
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
                      onClick={() => c.id != null && setPendingId(c.id)}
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
            form.reset({
              countryId: 0,
              name: "",
            });
          }
        }}
        title="Edit city"
        description="Update the city name and country used across project filters."
        footer={
          <DialogActions
            submitFormId={CITY_EDIT_FORM_ID}
            onCancel={() => {
              setEditing(null);
              form.reset({
                countryId: 0,
                name: "",
              });
            }}
            saveLabel="Save"
            saving={updateCity.isPending}
          />
        }
      >
        <Form {...form}>
          <form
            id={CITY_EDIT_FORM_ID}
            className="grid gap-4"
            onSubmit={(e) => void form.handleSubmit(onSubmitEdit)(e)}
          >
            <FormSelect
              form={form}
              name="countryId"
              label="Country"
              required
              valueType="number"
              placeholder={
                countriesQuery.isPending ? "Loading…" : "Select country"
              }
              options={countryOptions}
              disabled={countriesQuery.isPending || countryOptions.length === 0}
            />
            <FormTextInput
              form={form}
              name="name"
              label="City name"
              required
              placeholder="City name"
            />
          </form>
        </Form>
      </AppDialog>

      <ConfirmAlertDialog
        open={pendingId != null}
        onOpenChange={(o) => !o && setPendingId(null)}
        title="Delete city?"
        description="This cannot be undone. Projects linked to this city may block deletion."
        confirmLabel="Delete"
        destructive
        pending={deleteCity.isPending}
        onConfirm={async () => {
          if (pendingId == null) return;
          await deleteCity.mutateAsync(pendingId);
        }}
      />
    </>
  );
}
