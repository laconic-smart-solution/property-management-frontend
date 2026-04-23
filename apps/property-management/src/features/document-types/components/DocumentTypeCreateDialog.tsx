import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormTextInput } from "@repo/ui";
import { useForm } from "react-hook-form";
import { AppDialog, DialogActions } from "@property-management/components/AppDialog";
import {
  documentTypeCreateFormSchema,
  type DocumentTypeCreateFormValues,
} from "@property-management/features/document-types/schemas/document-type-form.schema";
import { useCreatePrtyDocumentType } from "@property-management/shared/queries/prty-document-type.query";
import type { PrtyDocumentTypeDto } from "@property-management/shared/types/prty-api.types";
import { useEffect } from "react";
import { HexColorPicker } from "react-colorful";

export const DOCUMENT_TYPE_CREATE_FORM_ID = "prty-document-type-create-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (row: PrtyDocumentTypeDto) => void;
};

export function DocumentTypeCreateDialog({ open, onOpenChange, onCreated }: Props) {
  const create = useCreatePrtyDocumentType();

  const form = useForm<DocumentTypeCreateFormValues>({
    resolver: zodResolver(documentTypeCreateFormSchema),
    defaultValues: { type: "", color: "#6366f1" },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({ type: "", color: "#6366f1" });
  }, [open, form]);

  const colorValue = form.watch("color") || "#6366f1";

  function normalizeHexColor(raw: string): string {
    const v = raw.trim();
    if (!v) return "#";
    return v.startsWith("#") ? v : `#${v}`;
  }

  async function onSubmit(values: DocumentTypeCreateFormValues) {
    const row = await create.mutateAsync({
      type: values.type.trim(),
      color: normalizeHexColor(values.color).toLowerCase(),
    });
    onOpenChange(false);
    if (row.id != null) onCreated?.(row);
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add document type"
      description="Document types classify uploads (e.g. lease, floor plan). Name and color appear in pickers across the admin."
      footer={
        <DialogActions
          submitFormId={DOCUMENT_TYPE_CREATE_FORM_ID}
          onCancel={() => onOpenChange(false)}
          saveLabel="Create"
          saving={create.isPending}
        />
      }
    >
      <Form {...form}>
        <form
          id={DOCUMENT_TYPE_CREATE_FORM_ID}
          className="grid gap-4 items-start"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormTextInput
            form={form}
            name="type"
            label="Name"
            required
            placeholder="e.g. Lease agreement"
          />
          <div className="grid gap-2">
            <label className="text-sm font-medium text-stone-700">Color</label>
            <div className="rounded-md border border-stone-200 bg-white p-3">
              <HexColorPicker
                color={
                  /^#([0-9a-fA-F]{6})$/.test(colorValue) ? colorValue : "#6366f1"
                }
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
  );
}
