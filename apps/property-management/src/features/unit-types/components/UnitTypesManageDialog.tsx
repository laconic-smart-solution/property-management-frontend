import { Button, EmptyState } from "@repo/ui";
import { Layers, Trash2 } from "lucide-react";
import { useState } from "react";
import { AppDialog } from "@property-management/components/AppDialog";
import { ConfirmAlertDialog } from "@property-management/components/ConfirmAlertDialog";
import {
  useDeletePrtyUnitType,
  usePrtyUnitTypes,
} from "@property-management/shared/queries/prty-unit-type.query";
import { UnitTypeCreateDialog } from "./UnitTypeCreateDialog";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function UnitTypesManageDialog({ open, onOpenChange }: Props) {
  const listQuery = usePrtyUnitTypes({ enabled: open });
  const deleteType = useDeletePrtyUnitType();
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const rows = (listQuery.data ?? []).filter((r) => r.id != null);

  return (
    <>
      <AppDialog
        open={open}
        onOpenChange={onOpenChange}
        title="Unit types"
        description="View and remove unit types. Types in use by units may fail to delete."
        footer={
          <div className="flex flex-wrap justify-between gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreateOpen(true)}
            >
              Add unit type
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
          </div>
        }
      >
        <div className="max-h-[min(24rem,60vh)] overflow-y-auto rounded-md border border-stone-200">
          {listQuery.isPending ? (
            <p className="p-4 text-sm text-stone-500">Loading…</p>
          ) : rows.length === 0 ? (
            <EmptyState
              size="compact"
              icon={Layers}
              title="No unit types yet"
              description="Create one to use it on the floor plan."
              className="border-0 bg-transparent shadow-none"
            />
          ) : (
            <ul className="divide-y divide-stone-100">
              {rows.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="inline-block size-3 shrink-0 rounded-sm border border-stone-200"
                      style={{
                        backgroundColor: r.color ?? "#ccc",
                      }}
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-stone-900">
                        {r.type ?? `Type #${r.id}`}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="text-destructive hover:bg-destructive/10 shrink-0"
                    aria-label={`Delete ${r.type}`}
                    onClick={() => r.id != null && setPendingId(r.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </AppDialog>

      <UnitTypeCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
      />

      <ConfirmAlertDialog
        open={pendingId != null}
        onOpenChange={(o) => !o && setPendingId(null)}
        title="Delete unit type?"
        description="This cannot be undone. Units referencing this type may block deletion."
        confirmLabel="Delete"
        destructive
        pending={deleteType.isPending}
        onConfirm={async () => {
          if (pendingId == null) return;
          await deleteType.mutateAsync(pendingId);
          setPendingId(null);
        }}
      />
    </>
  );
}
