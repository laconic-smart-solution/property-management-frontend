import { useCallback, useMemo, useState, type ReactNode } from "react";
import { Button, showToast } from "@repo/ui";
import type { LeaseFormData } from "./generate-lease-pdf";
import { buildLeaseHtml } from "./generate-lease-pdf";
import { downloadLeasePdf } from "./html2pdf-lease";

export type LeaseAgreementPreviewScreenProps = {
  /** Parsed lease JSON for preview + download (same shape as PDF pipeline). */
  data: LeaseFormData | null;
  /** Full filename including `.pdf`, passed to {@link downloadLeasePdf}. */
  downloadFileName: string;
  /** e.g. back button + lease title */
  headerStart?: ReactNode;
  /** Heading next to actions (default: Lease agreement) */
  heading?: ReactNode;
  isLoading?: boolean;
  loadError?: string | null;
  /** When `data` is null after a successful load */
  missingDataMessage?: string;
};

/**
 * Full-page lease agreement preview: same HTML as {@link buildLeaseHtml}, plus PDF download.
 */
export function LeaseAgreementPreviewScreen({
  data,
  downloadFileName,
  headerStart,
  heading = "Lease agreement",
  isLoading = false,
  loadError = null,
  missingDataMessage = "Agreement form data is not available for this lease yet.",
}: LeaseAgreementPreviewScreenProps) {
  const [downloading, setDownloading] = useState(false);

  const srcDoc = useMemo(
    () => (data != null ? buildLeaseHtml(data) : null),
    [data],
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
    <div className="mx-auto flex flex-col gap-4 pb-10">
      <div className="flex flex-wrap items-center gap-3">
        {headerStart}
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            {heading}
          </h1>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0 gap-1.5"
          disabled={data == null || downloading}
          onClick={() => void handleDownload()}
        >
          Download PDF
        </Button>
      </div>

      <div className="flex  flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-muted/20 shadow-sm">
        {isLoading ? (
          <div className="flex flex-1 items-center justify-center px-6 py-16 text-sm text-muted-foreground">
            Loading…
          </div>
        ) : loadError ? (
          <div className="flex flex-1 items-center justify-center px-6 py-16 text-center text-sm text-destructive">
            {loadError}
          </div>
        ) : srcDoc == null ? (
          <div className="flex flex-1 items-center justify-center px-6 py-16 text-center text-sm text-muted-foreground">
            {missingDataMessage}
          </div>
        ) : (
          <iframe
            title="Lease agreement preview"
            srcDoc={srcDoc}
            sandbox="allow-same-origin"
            className=" min-h-screen w-full flex-1 border-0 bg-background overflow-x-hidden"
          />
        )}
      </div>
    </div>
  );
}
