import { ArrowLeft, FileText, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { showToast } from "../../lib/show-toast";
import { Button } from "../ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "../ui/dialog";
import { RichTextEditor } from "./RichTextEditor";
import {
  dismissActiveMentionSuggestion,
  isMentionSuggestionInteraction,
} from "./mention/createMentionSuggestion";
import type { MentionVariable } from "./mention/types";

const PDF_PAGE_LAYOUT_STORAGE_KEY = "lcn.additional-form.pdf-page-layout";

/** Matches additional-form PDF export query/body values (Spring `AdditionalFormPdfPageSize`). */
export type RichTextPdfPageLayout = "A4" | "A5" | "LETTER";

function readStoredPdfPageLayout(): RichTextPdfPageLayout {
  if (typeof window === "undefined") return "A4";
  try {
    const v = window.localStorage.getItem(PDF_PAGE_LAYOUT_STORAGE_KEY);
    if (v === "A5" || v === "LETTER") return v;
    return "A4";
  } catch {
    return "A4";
  }
}

function persistPdfPageLayout(layout: RichTextPdfPageLayout) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PDF_PAGE_LAYOUT_STORAGE_KEY, layout);
  } catch {
    /* ignore quota / private mode */
  }
}

export type RichTextWorkspacePdfPreview = {
  /**
   * Returns PDF bytes for the current draft (caller should normalize HTML if needed).
   * `pageSize` selects paper geometry for server-side scaling/clamping (default A4).
   */
  fetchPreviewPdf: (
    draftHtml: string,
    pdfOptions?: { pageSize?: RichTextPdfPageLayout },
  ) => Promise<Blob>;
};

export type RichTextWorkspaceSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  value: string;
  onChange: (html: string) => void;
  onUploadImage?: (file: File) => Promise<string>;
  disabled?: boolean;
  placeholder?: string;
  /** Optional: open inline PDF preview using backend (contract additional-form export). */
  pdfPreview?: RichTextWorkspacePdfPreview;
  /** @-mention variables available inside the workspace editor. */
  mentionVariables?: MentionVariable[];
};

function revokeBlobUrl(url: string | null) {
  if (url) URL.revokeObjectURL(url);
}

function preventWorkspaceCloseOnMentionMenu(event: Event) {
  if (isMentionSuggestionInteraction(event.target)) {
    event.preventDefault();
  }
}

/**
 * Full-viewport rich-text workspace (dialog overlay) for long contract answers.
 */
export function RichTextWorkspaceSheet({
  open,
  onOpenChange,
  title,
  value,
  onChange,
  onUploadImage,
  disabled = false,
  placeholder,
  pdfPreview,
  mentionVariables,
}: RichTextWorkspaceSheetProps) {
  const [pdfPageLayout, setPdfPageLayout] = useState<RichTextPdfPageLayout>(() => readStoredPdfPageLayout());
  const [pdfOpen, setPdfOpen] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setPdfOpen(false);
      dismissActiveMentionSuggestion();
      setPdfUrl((old) => {
        revokeBlobUrl(old);
        return null;
      });
    }
  }, [open]);

  const onPreviewPdf = async () => {
    if (!pdfPreview || disabled) return;
    setPdfLoading(true);
    setPdfUrl((old) => {
      revokeBlobUrl(old);
      return null;
    });
    try {
      const blob = await pdfPreview.fetchPreviewPdf(value, { pageSize: pdfPageLayout });
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);
      setPdfOpen(true);
    } catch (e) {
      showToast.error({
        title: "Could not build PDF preview",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setPdfLoading(false);
    }
  };

  const closePdf = () => {
    setPdfOpen(false);
    setPdfUrl((old) => {
      revokeBlobUrl(old);
      return null;
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogContent
          className="fixed inset-0 left-0 top-0 z-50 flex h-screen w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 shadow-none duration-200 sm:rounded-none"
          aria-describedby={undefined}
          onPointerDownOutside={preventWorkspaceCloseOnMentionMenu}
          onInteractOutside={preventWorkspaceCloseOnMentionMenu}
          onFocusOutside={preventWorkspaceCloseOnMentionMenu}
        >
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <DialogDescription className="sr-only">
            Full-screen editor for formatted text and images.
          </DialogDescription>
          <header className="flex shrink-0 items-center gap-2 border-b border-border bg-card px-4 py-3 sm:gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-1.5"
              onClick={() => onOpenChange(false)}
            >
              <ArrowLeft className="size-4" />
              Back
            </Button>
            <h2 className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">{title}</h2>
            {pdfPreview ? (
              <div className="flex shrink-0 items-center gap-2">
                <label className="sr-only" htmlFor="rich-workspace-pdf-paper">
                  PDF paper size
                </label>
                <Select
                  value={pdfPageLayout}
                  onValueChange={(v) => {
                    const layout = v as RichTextPdfPageLayout;
                    setPdfPageLayout(layout);
                    persistPdfPageLayout(layout);
                  }}
                  disabled={disabled || pdfLoading}
                >
                  <SelectTrigger
                    id="rich-workspace-pdf-paper"
                    size="sm"
                    className="h-8 w-[7.5rem] text-xs"
                    aria-label="PDF paper size"
                  >
                    <SelectValue placeholder="Paper" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A4">A4</SelectItem>
                    <SelectItem value="A5">A5</SelectItem>
                    <SelectItem value="LETTER">US Letter</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            {pdfPreview ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 gap-1"
                disabled={disabled || pdfLoading}
                onClick={() => void onPreviewPdf()}
              >
                {pdfLoading ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                ) : (
                  <FileText className="size-3.5" aria-hidden />
                )}
                Preview PDF
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              className="shrink-0"
              onClick={() => onOpenChange(false)}
              disabled={disabled}
            >
              Done
            </Button>
          </header>
          {pdfOpen && pdfUrl ? (
            <div className="flex min-h-0 flex-1 flex-col bg-muted/20">
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-4 py-2">
                <p className="text-xs text-muted-foreground">
                  Final-layout PDF preview (unsaved changes included).
                  {pdfPageLayout === "LETTER" ? " Paper: US Letter." : ` Paper: ${pdfPageLayout}.`}
                </p>
                <Button type="button" variant="ghost" size="sm" onClick={closePdf}>
                  Back to editor
                </Button>
              </div>
              <iframe
                title="PDF preview"
                src={pdfUrl}
                className="h-full min-h-0 w-full flex-1 border-0 bg-background"
              />
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col items-center overflow-auto bg-muted/20 p-4 sm:p-6">
              <div className="relative w-full min-w-0 flex-1 overflow-visible">
                {open ? (
                  <RichTextEditor
                    value={value}
                    onChange={onChange}
                    disabled={disabled}
                    variant="workspace"
                    onUploadImage={onUploadImage}
                    placeholder={placeholder}
                    pageSize={pdfPageLayout}
                    className="h-full"
                    mentionVariables={mentionVariables}
                  />
                ) : null}
              </div>
            </div>
          )}
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}
