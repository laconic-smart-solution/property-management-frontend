import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";

export type InvoiceIssueRequirementsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lines: string[];
  /** "invoice" | "receipt" — wording only */
  documentLabel?: "invoice" | "receipt";
};

export function InvoiceIssueRequirementsDialog({
  open,
  onOpenChange,
  lines,
  documentLabel = "invoice",
}: InvoiceIssueRequirementsDialogProps) {
  const noun = documentLabel === "receipt" ? "receipt" : "invoice";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-amber-200/90 dark:border-amber-900/50">
        <DialogHeader>
          <DialogTitle className="text-amber-950 dark:text-amber-100">
            Cannot issue {noun} yet
          </DialogTitle>
          <DialogDescription className="text-left text-stone-700 dark:text-stone-300">
            You need to add the following before issuing this {noun}. Fix these
            in the form, then try again.
          </DialogDescription>
        </DialogHeader>
        <ul
          className="max-h-[min(320px,50vh)] list-disc space-y-2 overflow-y-auto pl-5 text-sm text-stone-900 dark:text-stone-100"
          aria-label="Missing issue requirements"
        >
          {lines.map((line, i) => (
            <li
              key={"issue-req-" + i + "-" + String(line).slice(0, 80)}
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
            OK
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
