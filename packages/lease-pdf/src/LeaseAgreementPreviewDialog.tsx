import { useEffect, useState } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";
import type { LeaseFormData } from "./generate-lease-pdf";
import { renderLeaseFormToPdfBlob } from "./html2pdf-lease";

export type LeaseAgreementPreviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: LeaseFormData | null;
};

type Phase = "idle" | "loading" | "ready" | "error";

/**
 * Generates a PDF from lease data (html2pdf), then shows it in a Radix dialog via blob URL + iframe.
 */
export function LeaseAgreementPreviewDialog({
  open,
  onOpenChange,
  data,
}: LeaseAgreementPreviewDialogProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");

  useEffect(() => {
    if (!open || data == null) {
      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setPhase("idle");
      return;
    }

    let cancelled = false;
    setPhase("loading");
    setPdfUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    void (async () => {
      try {
        const blob = await renderLeaseFormToPdfBlob(data);
        if (cancelled) return;
        setPdfUrl(URL.createObjectURL(blob));
        setPhase("ready");
      } catch {
        if (!cancelled) setPhase("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, data]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(96vw,56rem)]">
        <DialogHeader className="shrink-0 border-b px-4 py-3 text-left">
          <DialogTitle>Lease agreement preview</DialogTitle>
        </DialogHeader>

        <div className="relative flex min-h-[50vh] flex-1 flex-col bg-muted/20">
          {phase === "loading" ? (
            <div className="flex min-h-[min(50vh,24rem)] flex-1 items-center justify-center px-6 py-10 text-sm text-muted-foreground">
              Generating PDF…
            </div>
          ) : null}
          {phase === "error" ? (
            <div className="flex min-h-[min(50vh,24rem)] flex-1 items-center justify-center px-6 py-10 text-center text-sm text-destructive">
              Could not generate PDF preview.
            </div>
          ) : null}
          {phase === "ready" && pdfUrl != null ? (
            <iframe
              title="Lease agreement PDF preview"
              src={pdfUrl}
              className="h-[min(78vh,52rem)] min-h-[50vh] w-full flex-1 border-0 bg-background"
            />
          ) : null}
        </div>

        <DialogFooter className="shrink-0 border-t px-4 py-3 sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
