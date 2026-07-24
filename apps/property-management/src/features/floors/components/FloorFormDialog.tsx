import { zodResolver } from "@hookform/resolvers/zod";
import { cn, Form, FormSelect, FormTextInput } from "@repo/ui";
import { useEffect, useMemo } from "react";
import { useForm, useWatch, type Resolver, type UseFormReturn } from "react-hook-form";
import { AppDialog, DialogActions } from "@property-management/components/AppDialog";
import {
  floorFormSchema,
  type FloorFormValues,
} from "@property-management/features/floors/schemas/floor-form.schema";
import type { z } from "zod";
import {
  useCreatePrtyFloor,
  useUpdatePrtyFloor,
} from "@property-management/shared/queries/prty-floor.query";
import type { PrtyFloorDto } from "@property-management/shared/types/prty-api.types";
import { FloorStatus } from "@property-management/types/erd";
import { formatStatusLabel } from "@property-management/components/StatusBadge";

export const FLOOR_FORM_ID = "prty-floor-form";

const STATUS_OPTIONS = Object.values(FloorStatus).map((s) => ({
  value: s,
  label: formatStatusLabel(s),
}));

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  buildingId: number;
  editing: PrtyFloorDto | null;
};

function parseDim(raw: string | undefined): number {
  const n = Number(String(raw ?? "").trim());
  return Number.isFinite(n) ? n : 0;
}

export function FloorFormDialog({ open, onOpenChange, buildingId, editing }: Props) {
  const create = useCreatePrtyFloor();
  const update = useUpdatePrtyFloor();

  const form = useForm<z.input<typeof floorFormSchema>, unknown, FloorFormValues>({
    resolver: zodResolver(floorFormSchema) as Resolver<
      z.input<typeof floorFormSchema>,
      unknown,
      FloorFormValues
    >,
    defaultValues: {
      floorNumber: "1",
      displayName: "",
      width: "40",
      length: "30",
      status: "ACTIVE",
    },
  });

  const widthWatch = useWatch({ control: form.control, name: "width" });
  const lengthWatch = useWatch({ control: form.control, name: "length" });

  const previewAreaSqm = useMemo(() => {
    const w = parseDim(widthWatch);
    const l = parseDim(lengthWatch);
    if (w <= 0 || l <= 0) return null;
    return Math.round(w * l * 1000) / 1000;
  }, [widthWatch, lengthWatch]);

  useEffect(() => {
    if (!open) return;
    if (editing && editing.id != null) {
      form.reset({
        floorNumber: String(editing.floorNumber ?? 0),
        displayName: editing.displayName ?? "",
        width: String(editing.width ?? 40),
        length: String(editing.length ?? 30),
        status: editing.status ?? "ACTIVE",
      });
      return;
    }
    form.reset({
      floorNumber: "1",
      displayName: "",
      width: "40",
      length: "30",
      status: "ACTIVE",
    });
  }, [open, editing, form]);

  const saving = create.isPending || update.isPending;

  const formForFields = form as unknown as UseFormReturn<z.input<typeof floorFormSchema>>;

  async function onSubmit(values: FloorFormValues) {
    const body = {
      floorNumber: values.floorNumber,
      displayName: values.displayName.trim(),
      totalAreaSqm: values.totalAreaSqm,
      width: values.width,
      length: values.length,
      status: values.status,
    };
    if (editing?.id != null) {
      await update.mutateAsync({
        id: editing.id,
        body: {
          buildingId: editing.buildingId ?? buildingId,
          ...body,
        },
      });
    } else {
      await create.mutateAsync({
        buildingId,
        ...body,
      });
    }
    onOpenChange(false);
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit floor" : "Add floor"}
      footer={
        <DialogActions
          submitFormId={FLOOR_FORM_ID}
          onCancel={() => onOpenChange(false)}
          saveLabel={editing ? "Save changes" : "Add floor"}
          saving={saving}
        />
      }
    >
      <Form {...formForFields}>
        <form
          id={FLOOR_FORM_ID}
          className="grid gap-5"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormTextInput
            form={formForFields}
            name="floorNumber"
            label="Floor number"
            required
            type="number"
          />
          <FormTextInput
            form={formForFields}
            name="displayName"
            label="Display name"
            required
          />

          <div className="space-y-3">
            <p className="text-sm font-medium text-foreground">Floor plan dimensions</p>
            <p className="text-xs text-muted-foreground">
              Total area is calculated as width × length (square metres).
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormTextInput
                form={formForFields}
                name="width"
                label="Width (m)"
                required
                type="number"
                min={0}
                step="0.01"
              />
              <FormTextInput
                form={formForFields}
                name="length"
                label="Length (m)"
                required
                type="number"
                min={0}
                step="0.01"
              />
            </div>
            <div
              className={cn(
                "rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm",
                previewAreaSqm == null && "text-muted-foreground",
              )}
            >
              {previewAreaSqm != null ? (
                <span>
                  <span className="text-muted-foreground">Calculated floor area: </span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {previewAreaSqm.toLocaleString(undefined, {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 3,
                    })}{" "}
                    m²
                  </span>
                </span>
              ) : (
                "Enter width and length to see calculated area."
              )}
            </div>
          </div>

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
