import { buildLeaseHtml, type LeaseFormData } from "./generate-lease-pdf";

import { defaultHtml2PdfOptions } from "./html2pdf-options";
import { runHtml2Pdf } from "./html2pdf-worker";

/** Off-screen mount so html2canvas still paints content (avoid `opacity: 0`). */
function createHiddenLeasePdfRoot(html: string): HTMLDivElement {
  const container = document.createElement("div");
  container.setAttribute("aria-hidden", "true");
  // container.style.cssText = [
  //   "position:fixed",
  //   "left:-10000px",
  //   "top:0",
  //   "width:210mm",
  //   "box-sizing:border-box",
  //   "padding:20mm 18mm 25mm 18mm",
  //   "pointer-events:none",
  // ].join(";");
  container.innerHTML = html;
  document.body.appendChild(container);
  return container;
}

async function withHiddenLeaseRoot(
  data: LeaseFormData,
  run: (container: HTMLDivElement) => Promise<void>,
): Promise<void> {
  const container = createHiddenLeasePdfRoot(buildLeaseHtml(data));
  try {
    await run(container);
  } finally {
    container.remove();
  }
}

/**
 * Builds a PDF {@link Blob} from lease form data (same html2pdf pipeline as {@link downloadLeasePdf}).
 */
export async function renderLeaseFormToPdfBlob(
  data: LeaseFormData,
): Promise<Blob> {
  let blob!: Blob;
  await withHiddenLeaseRoot(data, async (container) => {
    await new Promise((r) => setTimeout(r, 100)); // let DOM paint
    blob = (await runHtml2Pdf()
      .set(defaultHtml2PdfOptions("lease-preview.pdf"))
      .from(container)
      .outputPdf("blob")) as Blob;
  });
  return blob;
}

/** Client-side PDF download — hidden `div` + html2pdf. */
export async function downloadLeasePdf(
  data: LeaseFormData,
  filename: string,
): Promise<void> {
  await withHiddenLeaseRoot(data, async (container) => {
    await new Promise((r) => setTimeout(r, 100)); // let DOM paint
    await runHtml2Pdf().set(defaultHtml2PdfOptions(filename)).from(container).save();
  });
}
