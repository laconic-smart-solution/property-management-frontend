import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
  FormImageInput,
  FormTextarea,
  showToast,
} from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import { uploadCustomerLilyImageFile } from "@customer-app/shared/api/customer-lily-image-client";
import { useSubmitMyInvoiceManualPayment } from "@customer-app/shared/queries/customer-invoice.query";

const manualPaymentFormSchema = z
  .object({
    file: z.instanceof(File).nullable(),
    note: z.string().optional(),
  })
  .refine((d) => d.file != null || Boolean(d.note?.trim()), {
    message: "Add a transfer slip image or a note.",
    path: ["file"],
  });

type ManualPaymentFormValues = z.infer<typeof manualPaymentFormSchema>;

export type CustomerManualPaymentDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: number | null;
  invoiceLabel?: string;
  onSuccess?: () => void;
};

export function CustomerManualPaymentDialog({
  open,
  onOpenChange,
  invoiceId,
  invoiceLabel,
  onSuccess,
}: CustomerManualPaymentDialogProps) {
  const submitMutation = useSubmitMyInvoiceManualPayment();
  const form = useForm<ManualPaymentFormValues>({
    resolver: zodResolver(manualPaymentFormSchema),
    defaultValues: { file: null, note: "" },
  });
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!open) {
      form.reset({ file: null, note: "" });
    }
  }, [open, form]);

  const handleOpenChange = (next: boolean) => {
    if (!next && !pending) {
      form.reset({ file: null, note: "" });
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open && invoiceId != null} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[min(90vh,640px)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Manual pay</DialogTitle>
          <DialogDescription>
            Upload your bank transfer slip
            {invoiceLabel ? ` for ${invoiceLabel}` : ""}. We will review your
            payment and update the invoice status to payment pending.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            className="space-y-3"
            onSubmit={form.handleSubmit(async (data) => {
              if (invoiceId == null) return;
              setPending(true);
              try {
                let imageUrl: string | undefined;
                if (data.file) {
                  imageUrl = await uploadCustomerLilyImageFile(
                    data.file,
                    "tax-invoice-payments",
                  );
                }
                const note = data.note?.trim() || undefined;
                await submitMutation.mutateAsync({
                  invoiceId,
                  imageUrl,
                  note,
                });
                showToast.success({
                  title: "Payment submitted",
                  description:
                    "Your transfer slip was received. Status is now payment pending while we review it.",
                });
                handleOpenChange(false);
                onSuccess?.();
              } catch (e: unknown) {
                showToast.error({
                  title: "Could not submit payment",
                  description: extractApiErrorMessage(e),
                });
              } finally {
                setPending(false);
              }
            })}
          >
            <FormImageInput
              form={form}
              name="file"
              label="Transfer slip (image)"
              disabled={pending}
            />
            <FormTextarea
              form={form}
              name="note"
              label="Note (optional if an image is added)"
              disabled={pending}
            />
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => handleOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Submitting…
                  </>
                ) : (
                  "Submit payment"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
