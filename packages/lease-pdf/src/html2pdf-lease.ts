import { buildLeaseHtml, type LeaseFormData } from "./generate-lease-pdf";

// @ts-expect-error html2pdf.js has no official TypeScript declarations
import html2pdfUntyped from "html2pdf.js";

type Html2PdfWorker = {
  set(options: Record<string, unknown>): Html2PdfWorker;
  from(src: HTMLElement): Html2PdfWorker & {
    save(filename?: string): Promise<void>;
    outputPdf(type: "blob"): Promise<Blob>;
  };
};

const html2pdf = html2pdfUntyped as () => Html2PdfWorker;

function pdfOptions(filename: string) {
  return {
    margin: [10, 10, 10, 10] as [number, number, number, number],
    filename,
    image: { type: "jpeg" as const, quality: 0.95 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
    },
    jsPDF: { unit: "mm" as const, format: "a4" as const, orientation: "portrait" as const },
  };
}

/** Off-screen mount so html2canvas still paints content (avoid `opacity: 0`). */
function createHiddenLeasePdfRoot(html: string): HTMLDivElement {
  const container = document.createElement("div");
  container.setAttribute("aria-hidden", "true");
  container.style.cssText = [
    "position:fixed",
    "left:-10000px",
    "top:0",
    "width:210mm",
    "box-sizing:border-box",
    "padding:20mm 18mm 25mm 18mm",
    "pointer-events:none",
  ].join(";");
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
export async function renderLeaseFormToPdfBlob(data: LeaseFormData): Promise<Blob> {
  let blob!: Blob;
  await withHiddenLeaseRoot(data, async (container) => {
    blob = (await html2pdf()
      .set(pdfOptions("lease-preview.pdf"))
      .from(container)
      .outputPdf("blob")) as Blob;
  });
  return blob;
}

/** Client-side PDF download — hidden `div` + html2pdf. */
export async function downloadLeasePdf(data: LeaseFormData, filename: string): Promise<void> {
  await withHiddenLeaseRoot(data, async (container) => {
    await html2pdf().set(pdfOptions(filename)).from(container).save(filename);
  });
}
