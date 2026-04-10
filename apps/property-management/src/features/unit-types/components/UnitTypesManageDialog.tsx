import { zodResolver } from "@hookform/resolvers/zod";
import { Button, EmptyState, Form, FormTextInput } from "@repo/ui";
import { Layers, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AppDialog, DialogActions } from "@property-management/components/AppDialog";
import { ConfirmAlertDialog } from "@property-management/components/ConfirmAlertDialog";
import {
  unitTypeEditFormSchema,
  type UnitTypeEditFormValues,
} from "@property-management/features/unit-types/schemas/unit-type-form.schema";
import {
  useDeletePrtyUnitType,
  usePrtyUnitTypes,
  useUpdatePrtyUnitType,
} from "@property-management/shared/queries/prty-unit-type.query";
import type { PrtyUnitTypeDto } from "@property-management/shared/types/prty-api.types";
import { HexColorPicker } from "react-colorful";
import { UnitTypeCreateDialog } from "./UnitTypeCreateDialog";

const UNIT_TYPE_EDIT_FORM_ID = "prty-unit-type-edit-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function UnitTypesManageDialog({ open, onOpenChange }: Props) {
  const listQuery = usePrtyUnitTypes({ enabled: open });
  const updateType = useUpdatePrtyUnitType();
  const deleteType = useDeletePrtyUnitType();
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<PrtyUnitTypeDto | null>(null);

  const form = useForm<UnitTypeEditFormValues>({
    resolver: zodResolver(unitTypeEditFormSchema),
    defaultValues: { type: "", color: "#6366f1" },
  });

  const rows = (listQuery.data ?? []).filter((r) => r.id != null);
  const colorValue = form.watch("color") || "#6366f1";

  function normalizeHexColor(raw: string): string {
    const v = raw.trim();
    if (!v) return "#";
    return v.startsWith("#") ? v : `#${v}`;
  }

  function openEdit(row: PrtyUnitTypeDto) {
    setEditing(row);
    form.reset({
      type: row.type ?? "",
      color: row.color ?? "#6366f1",
    });
  }

  async function onSubmitEdit(values: UnitTypeEditFormValues) {
    if (editing?.id == null) return;
    await updateType.mutateAsync({
      id: editing.id,
      body: {
        type: values.type.trim(),
        color: normalizeHexColor(values.color).toLowerCase(),
      },
    });
    setEditing(null);
    form.reset({ type: "", color: "#6366f1" });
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
        title="Unit types"
        description="View, edit, and remove unit types. Types in use by units may fail to delete."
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
                  <div className="flex shrink-0 gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      aria-label={`Edit ${r.type}`}
                      onClick={() => openEdit(r)}
                    >
                      <Pencil className="size-4" />
                    </Button>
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
            form.reset({ type: "", color: "#6366f1" });
          }
        }}
        title="Edit unit type"
        description="Update the unit type name and color used in floor plan and unit labels."
        footer={
          <DialogActions
            submitFormId={UNIT_TYPE_EDIT_FORM_ID}
            onCancel={() => {
              setEditing(null);
              form.reset({ type: "", color: "#6366f1" });
            }}
            saveLabel="Save"
            saving={updateType.isPending}
          />
        }
      >
        <Form {...form}>
          <form
            id={UNIT_TYPE_EDIT_FORM_ID}
            className="grid gap-4 items-start"
            onSubmit={(e) => void form.handleSubmit(onSubmitEdit)(e)}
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
