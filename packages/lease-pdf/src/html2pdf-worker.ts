import html2pdf from "html2pdf.js";

export type Html2PdfWorker = {
  set(options: Record<string, unknown>): Html2PdfWorker;
  from(src: HTMLElement): Html2PdfWorker & {
    save(filename?: string): Promise<void>;
    outputPdf(type: "blob"): Promise<Blob>;
  };
};

/** Typed entry point for html2pdf.js (no official types in older versions). */
export const runHtml2Pdf = html2pdf as () => Html2PdfWorker;
