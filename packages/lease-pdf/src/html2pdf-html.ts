import { defaultHtml2PdfOptions } from "./html2pdf-options";
import { runHtml2Pdf } from "./html2pdf-worker";

function createPdfMount(innerHtml: string): HTMLDivElement {
  const container = document.createElement("div");
  container.setAttribute("aria-hidden", "true");
  container.innerHTML = innerHtml;
  document.body.appendChild(container);
  return container;
}

/**
 * Renders arbitrary HTML (with embedded `<style>` if needed) into a PDF blob via html2canvas + jsPDF.
 * Intended for small documents such as additional-form response exports.
 */
export async function renderHtmlContentToPdfBlob(
  innerHtml: string,
  options: { filename?: string } = {},
): Promise<Blob> {
  const container = createPdfMount(innerHtml);
  try {
    await new Promise((r) => setTimeout(r, 150));
    return (await runHtml2Pdf()
      .set(defaultHtml2PdfOptions(options.filename ?? "document.pdf"))
      .from(container)
      .outputPdf("blob")) as Blob;
  } finally {
    container.remove();
  }
}

/** Saves the same HTML snapshot as a downloaded PDF file. */
export async function downloadHtmlContentAsPdf(
  innerHtml: string,
  filename: string,
): Promise<void> {
  const container = createPdfMount(innerHtml);
  try {
    await new Promise((r) => setTimeout(r, 150));
    await runHtml2Pdf().set(defaultHtml2PdfOptions(filename)).from(container).save();
  } finally {
    container.remove();
  }
}
