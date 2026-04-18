import html2pdf from "html2pdf.js";

export async function downloadReceiptPdf(
  element: HTMLElement,
  filename: string,
): Promise<void> {
  await html2pdf()
    .set({
      margin: [10, 10, 10, 10],
      filename,
      image: { type: "jpeg", quality: 0.92 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    })
    .from(element)
    .save();
}
