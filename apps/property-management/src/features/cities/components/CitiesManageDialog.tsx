import { Button, EmptyState } from "@repo/ui";
import { MapPin, Trash2 } from "lucide-react";
import { useState } from "react";
import { AppDialog } from "@property-management/components/AppDialog";
import { ConfirmAlertDialog } from "@property-management/components/ConfirmAlertDialog";
import {
  useDeletePrtyCity,
  usePrtyCities,
} from "@property-management/shared/queries/prty-geo.query";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CitiesManageDialog({ open, onOpenChange }: Props) {
  const citiesQuery = usePrtyCities({ enabled: open });
  const deleteCity = useDeletePrtyCity();
  const [pendingId, setPendingId] = useState<number | null>(null);

  const cities = (citiesQuery.data ?? []).filter((c) => c.id != null);

  return (
    <>
      <AppDialog
        open={open}
        onOpenChange={onOpenChange}
        title="Cities"
        description="View and remove cities. Cities in use by projects may fail to delete."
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
                </li>
              ))}
            </ul>
          )}
        </div>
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
