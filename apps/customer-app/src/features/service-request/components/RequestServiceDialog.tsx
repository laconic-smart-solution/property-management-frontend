import { useState } from "react";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@repo/ui";
import { useCreateServiceRequest } from "@customer-app/shared/queries/customer-service-request.query";
import type { ServiceRequestSourceType } from "@customer-app/shared/types/customer-service-request.types";

const MAX_LENGTH = 2000;

export type RequestServiceDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sourceType: ServiceRequestSourceType;
  sourceId: number;
  /** Shown in the description, e.g. the unit name. */
  unitLabel?: string;
};

export function RequestServiceDialog({
  open,
  onOpenChange,
  sourceType,
  sourceId,
  unitLabel,
}: RequestServiceDialogProps) {
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const createRequest = useCreateServiceRequest();
  const pending = createRequest.isPending;

  const submit = async () => {
    const text = description.trim();
    if (!text) {
      setError("Tell us what you need.");
      return;
    }
    if (text.length > MAX_LENGTH) {
      setError(`Keep it under ${MAX_LENGTH} characters.`);
      return;
    }
    setError(null);
    try {
      await createRequest.mutateAsync({ sourceType, sourceId, description: text });
      setDescription("");
      onOpenChange(false);
    } catch {
      // Error toast is shown by the mutation hook.
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request a service</DialogTitle>
          <DialogDescription>
            Describe what you need{unitLabel ? ` for ${unitLabel}` : ""}. The property team will reply
            in your messages with a price. Negotiate in chat, and accept the offer when you agree.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <label htmlFor="service-request-description" className="text-sm font-medium text-foreground">
            What do you need?
          </label>
          <textarea
            id="service-request-description"
            rows={5}
            value={description}
            disabled={pending}
            maxLength={MAX_LENGTH + 1}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="For example: extra cleaning on Friday, or a desk and chair for the meeting room."
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground"
          />
          <div className="flex items-center justify-between text-xs">
            <span className="text-destructive">{error ?? ""}</span>
            <span className="text-muted-foreground">
              {description.length}/{MAX_LENGTH}
            </span>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={pending} onClick={() => void submit()} className="text-white">
            {pending ? "Sending…" : "Send request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
