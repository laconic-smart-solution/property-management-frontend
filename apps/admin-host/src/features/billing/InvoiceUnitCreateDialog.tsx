import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  Form,
  FormTextInput,
} from "@repo/ui";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useCreateLilyInvoiceUnit } from "@/shared/queries/lily-invoice-unit.query";

export const invoiceUnitCreateFormSchema = z.object({
  unitName: z
    .string()
    .trim()
    .min(1, "Unit name is required")
    .max(100, "Unit name is too long"),
});

export type InvoiceUnitCreateFormValues = z.infer<
  typeof invoiceUnitCreateFormSchema
>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (unitType: string) => void;
};

export function InvoiceUnitCreateDialog({
  open,
  onOpenChange,
  onCreated,
}: Props) {
  const create = useCreateLilyInvoiceUnit();

  const form = useForm<InvoiceUnitCreateFormValues>({
    resolver: zodResolver(invoiceUnitCreateFormSchema),
    defaultValues: { unitName: "" },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({ unitName: "" });
  }, [open, form]);

  async function onSubmit(values: InvoiceUnitCreateFormValues) {
    const row = await create.mutateAsync({ type: values.unitName.trim() });
    const unitType = row.type?.trim();
    onOpenChange(false);
    if (unitType) onCreated?.(unitType);
  }

  function handleCreateClick() {
    void form.handleSubmit(onSubmit)();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogContent className="max-w-md border-stone-200">
          <DialogHeader>
            <DialogTitle>Add invoice unit</DialogTitle>
            <DialogDescription>
              Create a new unit of measure for invoice line items. It will be
              available globally for all organizations.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <div
              className="grid gap-4"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.defaultPrevented) {
                  e.preventDefault();
                  handleCreateClick();
                }
              }}
            >
              <FormTextInput
                form={form}
                name="unitName"
                label="Unit name"
                required
                placeholder="e.g. Session"
              />
            </div>
          </Form>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={create.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleCreateClick}
              disabled={create.isPending}
            >
              {create.isPending ? "Saving…" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}
