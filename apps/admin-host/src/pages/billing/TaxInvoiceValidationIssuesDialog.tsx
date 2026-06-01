import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";

export type TaxInvoiceValidationIssuesDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lines: string[];
};

export function TaxInvoiceValidationIssuesDialog({
  open,
  onOpenChange,
  lines,
}: TaxInvoiceValidationIssuesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-red-200/80 dark:border-red-900/50">
        <DialogHeader>
          <DialogTitle className="text-red-900 dark:text-red-100">
            Cannot review invoice yet
          </DialogTitle>
          <DialogDescription className="text-left text-stone-700 dark:text-stone-300">
            These fields need attention. The first one is focused in the form below.
            Fix the list, then try <strong>Review &amp; issue</strong> again.
          </DialogDescription>
        </DialogHeader>
        <ul
          className="max-h-[min(320px,50vh)] list-disc space-y-2 overflow-y-auto pl-5 text-sm text-stone-900 dark:text-stone-100"
          aria-label="Validation errors"
        >
          {lines.map((line, i) => (
            <li
              key={
                "validation-issue-" + i + "-" + String(line).slice(0, 120)
              }
            >
              {line}
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button
            type="button"
            className="bg-[#D49A42] text-white hover:bg-[#b8822f]"
            onClick={() => onOpenChange(false)}
          >
            Got it
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
