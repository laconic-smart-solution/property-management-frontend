import { useMemo, useState, useCallback } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  showToast,
} from "@repo/ui";
import type { LeaseFormData } from "./generate-lease-pdf";
import { buildLeaseHtml } from "./generate-lease-pdf";
import { downloadLeasePdf } from "./html2pdf-lease";

export type LeaseAgreementPreviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: LeaseFormData | null;
  /** Full filename including `.pdf` for the download action */
  downloadFileName?: string;
};

/**
 * Shows the lease as HTML ({@link buildLeaseHtml}) in a dialog iframe — same document the PDF pipeline renders.
 */
export function LeaseAgreementPreviewDialog({
  open,
  onOpenChange,
  data,
  downloadFileName = "lease-agreement.pdf",
}: LeaseAgreementPreviewDialogProps) {
  const [downloading, setDownloading] = useState(false);

  const srcDoc = useMemo(
    () => (open && data != null ? buildLeaseHtml(data) : null),
    [open, data],
  );

  const handleDownload = useCallback(async () => {
    if (data == null) return;
    setDownloading(true);
    try {
      await downloadLeasePdf(data, downloadFileName);
    } catch {
      showToast.error({ title: "Could not download PDF" });
    } finally {
      setDownloading(false);
    }
  }, [data, downloadFileName]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(96vw,56rem)]">
        <DialogHeader className="shrink-0 border-b px-4 py-3 text-left">
          <DialogTitle>Lease agreement preview</DialogTitle>
        </DialogHeader>

        <div className="relative flex min-h-[50vh] flex-1 flex-col bg-muted/20">
          {open && data != null && srcDoc != null ? (
            <iframe
              title="Lease agreement preview"
              srcDoc={srcDoc}
              sandbox="allow-same-origin"
              className="h-[min(78vh,52rem)] min-h-[50vh] w-full flex-1 border-0 bg-background"
            />
          ) : open && data == null ? (
            <div className="flex min-h-[min(50vh,24rem)] flex-1 items-center justify-center px-6 py-10 text-sm text-muted-foreground">
              Nothing to preview.
            </div>
          ) : null}
        </div>

        <DialogFooter className="shrink-0 border-t px-4 py-3 sm:justify-end sm:gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={data == null || downloading}
            onClick={() => void handleDownload()}
          >
            Download PDF
          </Button>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
