import { useEffect, useState } from "react";
import type { InvoiceFormValues } from "@/pages/billing/invoice-form.schema";
import type { TaxInvoiceFormValues } from "@/pages/billing/tax-invoice-form.schema";
import { LilyAuthenticatedFileImage } from "@/pages/billing/LilyAuthenticatedFileImage";
import {
  isReceiptDocumentTitle,
  toPrintedCopyDocumentTitle,
} from "@/pages/billing/tax-invoice-document-kind";
import { resolveInvoiceTemplateRevision } from "@/pages/billing/invoice-template-revision";
import {
  computeItemsSubtotal,
  computeTaxInvoiceDiscountAppliedThb,
} from "@/pages/billing/tax-invoice-form.totals";
import { cn } from "@repo/ui";

function InvoiceFooterRoleImage({
  source,
  alt,
}: {
  source?: string | null;
  alt: string;
}) {
  const trimmed = source?.trim() ?? "";
  if (!trimmed) {
    return <span className="flex h-10 w-full items-center justify-center" aria-hidden />;
  }
  if (trimmed.startsWith("blob:") || trimmed.startsWith("data:")) {
    return (
      <span className="flex h-10 w-full items-center justify-center">
        <img src={trimmed} alt={alt} className="max-h-10 max-w-[88px] object-contain" />
      </span>
    );
  }
  return (
    <LilyAuthenticatedFileImage
      source={trimmed}
      alt={alt}
      className="flex h-10 w-full items-center justify-center"
      imgClassName="max-h-10 max-w-[88px] object-contain"
      minHeightClass="min-h-8"
    />
  );
}

function formatThb(n: number): string {
  return new Intl.NumberFormat("en-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

/**
 * Converts a numeric amount into formal Thai Baht Text words.
 * e.g. 6420.00 -> "หกพันสี่ร้อยยี่สิบบาทถ้วน"
 */
export function thaiBahtText(num: number | string | null | undefined): string {
  if (num == null) return "ศูนย์บาทถ้วน";
  const n = typeof num === "string" ? parseFloat(num.replace(/,/g, "")) : num;
  if (isNaN(n) || n === 0) return "ศูนย์บาทถ้วน";

  const isNegative = n < 0;
  const abs = Math.abs(n);
  const fixed = abs.toFixed(2);
  const [bahtStr, satangStr] = fixed.split(".");

  const thaiDigits = ["ศูนย์", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"];
  const thaiUnits = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน"];

  function convertGroup(digits: string, isNotFirstGroup: boolean): string {
    let result = "";
    const len = digits.length;
    for (let i = 0; i < len; i++) {
      const d = parseInt(digits[i], 10);
      const pos = len - i - 1;
      if (d === 0) continue;

      if (pos === 0) {
        if (d === 1 && (len > 1 || isNotFirstGroup)) {
          result += digits.length === 1 && !isNotFirstGroup ? "หนึ่ง" : "เอ็ด";
        } else {
          result += thaiDigits[d];
        }
      } else if (pos === 1) {
        if (d === 1) result += "สิบ";
        else if (d === 2) result += "ยี่สิบ";
        else result += thaiDigits[d] + "สิบ";
      } else {
        result += thaiDigits[d] + thaiUnits[pos];
      }
    }
    return result;
  }

  let bahtText = "";
  let str = bahtStr;
  const groups: string[] = [];
  while (str.length > 0) {
    const start = Math.max(0, str.length - 6);
    groups.unshift(str.slice(start));
    str = str.slice(0, start);
  }

  for (let i = 0; i < groups.length; i++) {
    const gText = convertGroup(groups[i], i > 0);
    if (gText) {
      bahtText += gText;
      if (i < groups.length - 1) {
        bahtText += "ล้าน";
      }
    }
  }

  let satangText = "";
  if (satangStr && satangStr !== "00") {
    satangText = convertGroup(satangStr, false);
  }

  let res = "";
  if (bahtText) {
    res += bahtText + "บาท";
  }
  if (satangText) {
    res += satangText + "สตางค์";
  } else {
    res += "ถ้วน";
  }

  return (isNegative ? "ลบ" : "") + res;
}

function formatThaiTaxIdDisplay(raw: string): string {
  const t = (raw ?? "").trim();
  if (!t) return "";
  const d = t.replace(/\D/g, "");
  if (d.length !== 13) return "";
  if (/^0{13}$/.test(d)) return "";
  return `${d.slice(0, 1)}-${d.slice(1, 5)}-${d.slice(5, 10)}-${d.slice(10, 12)}-${d.slice(12, 13)}`;
}

function formatReceivedAtFromIso(iso: string | null | undefined): string {
  if (!iso?.trim()) return "—";
  const trimmed = iso.trim();
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
    return trimmed;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (match) {
    const [, y, m, d] = match;
    return `${d}/${m}/${y}`;
  }
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return trimmed;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = String(d.getFullYear());
  return `${dd}/${mm}/${yyyy}`;
}

/** Lily receipt API: `approveByUser*` + `approvedDate` — shown as “Received by” on the document (not signature dates). */
export type InvoicePreviewReceivedByFromApi = {
  userId?: number | null;
  userName?: string | null;
  userEmail?: string | null;
  atIso?: string | null;
};

/** Scroll/focus target on the tax invoice editor when the user clicks a preview region. */
export type TaxInvoicePreviewNavTarget =
  | { kind: "seller" }
  | { kind: "customer" }
  | { kind: "document" }
  | { kind: "line"; index: number }
  | { kind: "totals" }
  | { kind: "remarks" }
  | { kind: "signatures" }
  | { kind: "template" };

export type InvoicePreviewProps = {
  data: TaxInvoiceFormValues | InvoiceFormValues;
  className?: string;
  id?: string;
  /** Extra blank rows in the line table (print-style spacing). */
  minLineRows?: number;
  /**
   * When set, the “Received by” block uses API fields (Lily `approveByUser*`, `approvedDate`)
   * instead of {@link TaxInvoiceFormValues.signatures.receivedByDate}.
   */
  receivedByFromApi?: InvoicePreviewReceivedByFromApi | null;
  /** When true, preview regions are clickable to jump to the matching form section. */
  interactive?: boolean;
  onNavigate?: (target: TaxInvoicePreviewNavTarget) => void;
  /** Tighter layout when shown beside the editor (avoids forced full-page height). */
  embedded?: boolean;
};

/**
 * Opens the browser's native print dialog for the invoice preview element via an isolated iframe.
 * Preserves exact on-screen styling, backgrounds, Thai typography, and border lines.
 * From the print dialog, users can print directly or choose "Save as PDF" to download.
 */
export function printInvoiceDocument(
  elementId: string = "invoice-paper-preview",
  documentTitle?: string,
): void {
  const previewEl = document.getElementById(elementId);
  if (!previewEl) {
    window.print();
    return;
  }

  const printFrame = document.createElement("iframe");
  printFrame.style.position = "fixed";
  printFrame.style.left = "-10000px";
  printFrame.style.top = "0";
  printFrame.style.width = "210mm";
  printFrame.style.height = "297mm";
  printFrame.style.border = "0";
  printFrame.style.opacity = "0";
  printFrame.setAttribute("aria-hidden", "true");
  document.body.appendChild(printFrame);

  const frameDoc = printFrame.contentWindow?.document;
  if (!frameDoc) {
    window.print();
    return;
  }

  const title = documentTitle?.trim() || "Invoice";

  const sheetsHost = document.createElement("div");
  sheetsHost.innerHTML = previewEl.outerHTML;
  const originalSheet = sheetsHost.firstElementChild as HTMLElement | null;
  if (originalSheet) originalSheet.removeAttribute("id");
  const originalHtml = originalSheet?.outerHTML ?? previewEl.outerHTML;

  function printCopySheetHtml(): string {
    const wrap = document.createElement("div");
    wrap.innerHTML = originalHtml;
    const sheet = wrap.firstElementChild as HTMLElement | null;
    if (!sheet) return "";
    sheet.removeAttribute("id");
    const th = sheet.querySelector('[data-invoice-title="th"]');
    const en = sheet.querySelector('[data-invoice-title="en"]');
    if (th) th.textContent = toPrintedCopyDocumentTitle(th.textContent ?? "");
    if (en) en.textContent = toPrintedCopyDocumentTitle(en.textContent ?? "");
    return sheet.outerHTML;
  }

  const printSheetsHtml = `${originalHtml}${printCopySheetHtml()}${printCopySheetHtml()}`;

  frameDoc.open();
  frameDoc.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="google" content="notranslate" />
        <title>${title}</title>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+Thai:wght@400;600;700&amp;family=Noto+Serif:wght@400;600;700&amp;display=swap" />
        ${Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
          .map((s) => s.outerHTML)
          .join("\n")}
        <style>
          @page {
            size: A4 portrait;
            margin: 0;
          }
          html, body {
            width: 210mm !important;
            min-height: 297mm !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #fff !important;
            color: #000 !important;
            font-family: "Times New Roman", Times, "Noto Serif Thai", serif;
          }
          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          #${elementId}, .invoice-paper-sheet {
            width: 210mm !important;
            min-width: 210mm !important;
            max-width: 210mm !important;
            min-height: 297mm !important;
            height: 297mm !important;
            box-shadow: none !important;
            border: none !important;
            margin: 0 !important;
            padding: 10mm 4mm !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: flex-start !important;
            box-sizing: border-box !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            page-break-after: always !important;
            break-after: page !important;
            overflow: hidden !important;
          }
          .invoice-paper-sheet:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }
          .invoice-baht-cell {
            position: relative !important;
          }
          .invoice-template-rev {
            position: absolute !important;
            right: 6px !important;
            top: 50% !important;
            transform: translateY(-50%) !important;
            font-size: 10px !important;
            font-weight: 400 !important;
            letter-spacing: 0 !important;
            text-transform: none !important;
            color: #000 !important;
          }
          .invoice-baht-chip {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            height: 37px !important;
            background: #f2ab46 !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            border: 1px solid #000 !important;
            border-top: none !important;
            border-left: none !important;
          }
          .invoice-items-table thead tr,
          .invoice-items-table th {
            background-color: #f2ab46 !important;
          }
          .invoice-seller-header {
            flex-shrink: 0 !important;
            padding-top: 1mm !important;
            padding-bottom: 2mm !important;
          }
          .invoice-meta-header {
            flex-shrink: 0 !important;
            padding-top: 2mm !important;
            padding-bottom: 2mm !important;
          }
          .invoice-meta-kv {
            display: grid !important;
            grid-template-columns: auto minmax(0, 1fr) auto auto !important;
            column-gap: 6px !important;
            row-gap: 2px !important;
          }
          .invoice-table-section {
            display: flex !important;
            flex-direction: column !important;
            flex: 1 1 auto !important;
            min-height: 0 !important;
          }
          .invoice-items-wrap {
            flex: 1 1 auto !important;
            min-height: 0 !important;
            height: 100% !important;
          }
          .invoice-items-table {
            height: 100% !important;
            width: 100% !important;
            border-collapse: collapse !important;
          }
          .invoice-items-table thead {
            display: table-header-group !important;
          }
          .invoice-items-table tbody.invoice-items-tbody {
            display: table-row-group !important;
            height: 100% !important;
          }
          .invoice-items-table tbody.invoice-items-tbody tr {
            height: auto !important;
          }
          .invoice-items-table tbody.invoice-items-tbody tr.invoice-items-fill {
            height: 100% !important;
          }
          .invoice-items-table tbody.invoice-items-tbody tr.invoice-items-fill td {
            border-bottom: none !important;
          }
          .invoice-items-table tbody.invoice-items-tbody td {
            vertical-align: top !important;
          }
          .invoice-items-table tbody.invoice-items-tbody tr.invoice-items-fill td.invoice-ref-cell {
            vertical-align: bottom !important;
          }
          .invoice-items-table tbody.invoice-items-tbody td > div {
            min-height: 0 !important;
          }
          .invoice-totals-table {
            flex-shrink: 0 !important;
            height: auto !important;
            width: 100% !important;
            border-collapse: collapse !important;
          }
          .invoice-totals-tbody {
            display: table-row-group !important;
            height: auto !important;
          }
          .invoice-totals-tbody tr {
            height: auto !important;
          }
          .invoice-totals-tbody td {
            height: auto !important;
          }
          .invoice-maintenance-tbody {
            display: table-row-group !important;
            height: auto !important;
          }
          .invoice-maintenance-tbody tr {
            height: auto !important;
          }
          .invoice-maintenance-tbody td {
            height: auto !important;
          }
          .invoice-footer-table {
            flex-shrink: 0 !important;
            width: 100% !important;
          }
          .invoice-bottom-center-label {
            padding-top: 0 !important;
            padding-bottom: 0 !important;
            line-height: 1 !important;
          }
          .invoice-signature-spacer div {
            min-height: 12px !important;
            height: 12px !important;
          }
          .invoice-signatures-grid-3,
          .invoice-signatures-grid-4 {
            display: grid !important;
            width: 100% !important;
          }
          .invoice-signatures-grid-3 {
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
          }
          .invoice-signatures-grid-4 {
            grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
          }
          .invoice-sig-col {
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            justify-content: flex-end !important;
            text-align: center !important;
            position: relative !important;
          }
          .invoice-sig-date-wrap {
            position: relative !important;
            width: 100% !important;
            padding-top: 12px !important;
            text-align: center !important;
          }
          .invoice-sig-date-value {
            position: absolute !important;
            left: 0 !important;
            right: 0 !important;
            top: 4px !important;
            text-align: center !important;
          }
        </style>
      </head>
      <body>
        ${printSheetsHtml}
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.focus();
              window.print();
              setTimeout(function() {
                if (window.frameElement) {
                  window.frameElement.remove();
                }
              }, 1000);
            }, 400);
          };
        </script>
      </body>
    </html>
  `);
  frameDoc.close();
}

function previewHotspotClass(interactive: boolean, extra?: string) {
  return cn(
    extra,
    interactive &&
      "cursor-pointer rounded-sm transition-colors hover:bg-amber-100/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49A42]/55 focus-visible:ring-offset-1",
  );
}

function fireNavigate(
  interactive: boolean,
  onNavigate: InvoicePreviewProps["onNavigate"],
  target: TaxInvoicePreviewNavTarget,
) {
  if (!interactive || !onNavigate) return;
  onNavigate(target);
}

/**
 * B2B tax invoice layout — binds to {@link TaxInvoiceFormValues} for print / preview.
 */
export function InvoicePreview({
  data,
  className,
  id = "invoice-paper-preview",
  minLineRows = 3,
  receivedByFromApi = null,
  interactive = false,
  onNavigate,
  embedded = false,
}: InvoicePreviewProps) {
  const {
    seller,
    customer,
    document: doc,
    items,
    vatEnabled,
    vatPercent,
    subtotal,
    vatAmount,
    grandTotal,
    maintenanceBreakdown,
    remarks,
    signatures,
    templateRevision,
  } = data;
  const templateRevisionText = resolveInvoiceTemplateRevision(templateRevision);
  const lines = items ?? [];
  const discountEnabled =
    data.discountEnabled === "yes"
      ? "yes"
      : data.discountEnabled === "no"
        ? "no"
        : "yes";
  const discountAppliedDisplay = computeTaxInvoiceDiscountAppliedThb(
    computeItemsSubtotal(lines),
    {
      discount: data.discount,
      discountKind: data.discountKind ?? "fixed",
      discountPercentage: data.discountPercentage ?? 0,
      discountEnabled,
    },
  );
  const showDiscountRow = discountEnabled === "yes" && discountAppliedDisplay > 0;
  const showVatRow = vatEnabled === "yes";
  const totalsRowSpan =
    1 + (showDiscountRow ? 1 : 0) + (showVatRow ? 1 : 0) + 1;
  const isReceiptDoc = isReceiptDocumentTitle(doc.documentTitleEn);
  const docTitleEn =
    doc.documentTitleEn?.trim() || (isReceiptDoc ? "TAX INVOICE & RECEIPT" : "ORIGINAL INVOICE");
  const docTitleTh = doc.documentTitleTh?.trim();
  const useApiReceivedBy = receivedByFromApi != null;
  const hasApiReceivedByContent = useApiReceivedBy
    ? Boolean(
        (receivedByFromApi.userId != null && receivedByFromApi.userId > 0) ||
        receivedByFromApi.userName?.trim() ||
        receivedByFromApi.userEmail?.trim() ||
        receivedByFromApi.atIso?.trim(),
      )
    : false;
  const showReceivedBy =
    isReceiptDoc ||
    hasApiReceivedByContent ||
    Boolean(signatures.receivedByDate?.trim());
  const showSignatureRow = Boolean(
    signatures.customerDate ||
      showReceivedBy ||
      signatures.accountantDate ||
      signatures.approvedByDate ||
      signatures.accountantSignatureImageUrl?.trim() ||
      signatures.approvedBySignatureImageUrl?.trim(),
  );

  const contactBits = [
    seller.phone?.trim() ? `Tel: ${seller.phone.trim()}` : null,
    seller.email?.trim() ? seller.email.trim() : null,
    seller.taxId ? `Tax ID: ${formatThaiTaxIdDisplay(seller.taxId)}` : null,
  ]
    .filter(Boolean)
    .join(" | ");

  const [fileLogoUrl, setFileLogoUrl] = useState<string | null>(null);
  useEffect(() => {
    if (seller.logoFile instanceof File) {
      const u = URL.createObjectURL(seller.logoFile);
      setFileLogoUrl(u);
      return () => {
        URL.revokeObjectURL(u);
      };
    }
    setFileLogoUrl(null);
  }, [seller.logoFile]);

  const [fileStampUrl, setFileStampUrl] = useState<string | null>(null);
  useEffect(() => {
    if (seller.stampFile instanceof File) {
      const u = URL.createObjectURL(seller.stampFile);
      setFileStampUrl(u);
      return () => {
        URL.revokeObjectURL(u);
      };
    }
    setFileStampUrl(null);
  }, [seller.stampFile]);

  const [fileSignatureUrl, setFileSignatureUrl] = useState<string | null>(null);
  useEffect(() => {
    if (seller.signatureFile instanceof File) {
      const u = URL.createObjectURL(seller.signatureFile);
      setFileSignatureUrl(u);
      return () => {
        URL.revokeObjectURL(u);
      };
    }
    setFileSignatureUrl(null);
  }, [seller.signatureFile]);

  const footerReferenceInvoice = [...lines]
    .reverse()
    .map((row) => row.referenceInvoice?.trim() ?? "")
    .find((ref) => ref.length > 0) ?? "";

  const sellerLogoSource = fileLogoUrl || seller.logoUrl?.trim() || "";
  const sellerStampSource = fileStampUrl || seller.stampImageUrl?.trim() || "";
  const sellerSignatureSource =
    fileSignatureUrl || seller.signatureImageUrl?.trim() || "";

  return (
    <div
      id={id}
      translate="no"
      className={cn(
        "notranslate invoice-paper-sheet box-border bg-white text-[11px] leading-[1.25] text-black shadow-md",
        'font-["Times_New_Roman",Times,"Noto_Serif_Thai",serif]',
        "mx-auto flex h-[297mm] min-h-[297mm] flex-col",
        "w-[210mm] min-w-[210mm] max-w-[210mm]",
        "px-[4mm] py-[10mm]",
        className,
      )}
    >
      {/* Header — centered wordmark + company block. */}
      <div
        className={previewHotspotClass(interactive, "invoice-seller-header shrink-0 text-center pb-2 border-b border-black rounded-none!")}
        role={interactive ? "button" : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? "Edit seller section" : undefined}
        onClick={() => fireNavigate(interactive, onNavigate, { kind: "seller" })}
        onKeyDown={(e) => {
          if (!interactive) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fireNavigate(interactive, onNavigate, { kind: "seller" });
          }
        }}
      >
        {sellerLogoSource ? (
          <div className="mb-1 flex justify-center">
            {sellerLogoSource.startsWith("blob:") || sellerLogoSource.startsWith("data:") ? (
              <img
                src={sellerLogoSource}
                alt={seller.companyName || "Logo"}
                className="max-h-16 max-w-[280px] object-contain"
              />
            ) : (
              <LilyAuthenticatedFileImage
                source={sellerLogoSource}
                alt={seller.companyName || "Logo"}
                className="flex justify-center"
                imgClassName="max-h-16 max-w-[280px] object-contain"
                minHeightClass="min-h-8"
              />
            )}
          </div>
        ) : null}
        <p className="font-bold text-[15px] text-black">
          {seller.companyName}
        </p>
        {seller.address?.trim() ? (
          <p className="text-[11px] font-semibold text-black leading-snug mt-0.5 whitespace-pre-wrap">
            {seller.address}
          </p>
        ) : null}
        {contactBits ? (
          <p className="text-[11px] font-semibold text-black leading-snug mt-0.5">
            {contactBits}
          </p>
        ) : null}
      </div>

      {/* Titles sit above; customer + date fields share one 4-column grid. */}
      <div className="invoice-meta-header shrink-0 py-2 text-[12px] leading-snug">
        {docTitleTh ? (
          <div
            className={previewHotspotClass(interactive, "mb-0.5 text-right")}
            role={interactive ? "button" : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={interactive ? "Edit document section" : undefined}
            onClick={() =>
              fireNavigate(interactive, onNavigate, { kind: "document" })
            }
            onKeyDown={(e) => {
              if (!interactive) return;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fireNavigate(interactive, onNavigate, { kind: "document" });
              }
            }}
          >
            <p
              data-invoice-title="th"
              className="font-bold text-[13px] text-black leading-tight"
            >
              {docTitleTh}
            </p>
          </div>
        ) : null}
        <div className="invoice-meta-kv grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-start gap-x-1.5 gap-y-0.5">
          <span
            className={previewHotspotClass(interactive, "text-right font-bold whitespace-nowrap")}
            onClick={() => fireNavigate(interactive, onNavigate, { kind: "customer" })}
          >
            CUSTOMER NAME:
          </span>
          <span
            className={previewHotspotClass(
              interactive,
              "min-w-0 text-left break-words [overflow-wrap:anywhere]",
            )}
            onClick={() => fireNavigate(interactive, onNavigate, { kind: "customer" })}
          >
            {customer.name}
          </span>
          <p
            data-invoice-title="en"
            className={previewHotspotClass(
              interactive,
              "col-span-2 text-right font-bold uppercase text-[13px] text-black leading-tight",
            )}
            onClick={() => fireNavigate(interactive, onNavigate, { kind: "document" })}
          >
            {docTitleEn}
          </p>
          <span
            className={previewHotspotClass(interactive, "text-right font-bold whitespace-nowrap")}
            onClick={() => fireNavigate(interactive, onNavigate, { kind: "customer" })}
          >
            TAX ID:
          </span>
          <span
            className={previewHotspotClass(interactive, "min-w-0 text-left break-words")}
            onClick={() => fireNavigate(interactive, onNavigate, { kind: "customer" })}
          >
            {formatThaiTaxIdDisplay(customer.taxId) || customer.taxId?.trim() || ""}
          </span>
          <span
            className={previewHotspotClass(interactive, "text-right font-bold whitespace-nowrap")}
            onClick={() => fireNavigate(interactive, onNavigate, { kind: "document" })}
          >
            DATE:
          </span>
          <span
            className={previewHotspotClass(interactive, "text-left whitespace-nowrap")}
            onClick={() => fireNavigate(interactive, onNavigate, { kind: "document" })}
          >
            {doc.documentDate}
          </span>

          <span
            className={previewHotspotClass(interactive, "text-right font-bold whitespace-nowrap")}
            onClick={() => fireNavigate(interactive, onNavigate, { kind: "customer" })}
          >
            ADDRESS:
          </span>
          <span
            className={previewHotspotClass(
              interactive,
              "min-w-0 text-left break-words [overflow-wrap:anywhere] whitespace-pre-wrap",
            )}
            onClick={() => fireNavigate(interactive, onNavigate, { kind: "customer" })}
          >
            {customer.address?.trim() || "—"}
          </span>
          <span
            className={previewHotspotClass(interactive, "text-right font-bold whitespace-nowrap")}
            onClick={() => fireNavigate(interactive, onNavigate, { kind: "document" })}
          >
            {isReceiptDoc ? "TAX INVOICE NO:" : "INVOICE NO:"}
          </span>
          <span
            className={previewHotspotClass(interactive, "text-left break-words")}
            onClick={() => fireNavigate(interactive, onNavigate, { kind: "document" })}
          >
            {doc.taxInvoiceNumber}
          </span>

          <span
            className={previewHotspotClass(interactive, "text-right font-bold whitespace-nowrap")}
            onClick={() => fireNavigate(interactive, onNavigate, { kind: "customer" })}
          >
            Tel:
          </span>
          <span
            className={previewHotspotClass(interactive, "min-w-0 text-left")}
            onClick={() => fireNavigate(interactive, onNavigate, { kind: "customer" })}
          >
            {customer.phone?.trim() || "-"}
          </span>
          {doc.dueDate?.trim() ? (
            <>
              <span
                className={previewHotspotClass(interactive, "text-right font-bold whitespace-nowrap")}
                onClick={() => fireNavigate(interactive, onNavigate, { kind: "document" })}
              >
                DUE DATE:
              </span>
              <span
                className={previewHotspotClass(interactive, "text-left whitespace-nowrap")}
                onClick={() => fireNavigate(interactive, onNavigate, { kind: "document" })}
              >
                {doc.dueDate.trim()}
              </span>
            </>
          ) : (
            <>
              <span />
              <span />
            </>
          )}
        </div>
      </div>

      <div className="invoice-table-section flex min-h-0 flex-1 flex-col">
        <div className="invoice-items-wrap min-h-0 flex-1">
        <table className="invoice-items-table h-full w-full table-fixed">
          <colgroup>
            <col className="w-[7%]" />
            <col className="w-[41%]" />
            <col className="w-[10%]" />
            <col className="w-[10%]" />
            <col className="w-[16%]" />
            <col className="w-[16%]" />
          </colgroup>
          <thead>
            <tr className="bg-[#f2ab46] border-black text-center text-[10px] sm:text-[11px]">
              <th className="border border-black p-1 sm:p-1.5 w-[38px] sm:w-12 leading-tight">
                <div>ลำดับ</div>
                <div className="font-semibold text-[9px] sm:text-[11px]">No.</div>
              </th>
              <th className="border border-black p-1 sm:p-1.5 leading-tight text-center">
                <div>รายการ</div>
                <div className="font-semibold text-[9px] sm:text-[11px]">Details</div>
              </th>
              <th className="border border-black p-1 sm:p-1.5 w-[64px] sm:w-20 leading-tight">
                <div>จำนวน</div>
                <div className="font-semibold text-[9px] sm:text-[11px]">Quantity</div>
              </th>
              <th className="border border-black p-1 sm:p-1.5 w-[56px] sm:w-18 leading-tight">
                <div>หน่วย</div>
                <div className="font-semibold text-[9px] sm:text-[11px]">Unit</div>
              </th>
              <th className="border border-black p-1 sm:p-1.5 w-[76px] sm:w-24 leading-tight">
                <div>ราคาต่อหน่วย</div>
                <div className="font-semibold text-[9px] sm:text-[11px]">Unit Price</div>
              </th>
              <th className="border border-black p-1 sm:p-1.5 w-[76px] sm:w-24 leading-tight">
                <div>จำนวนเงิน</div>
                <div className="font-semibold text-[9px] sm:text-[11px]">Amount</div>
              </th>
            </tr>
          </thead>
          <tbody className="invoice-items-tbody">
            {lines.map((row, lineIndex) => (
              <tr
                key={row.no}
                className={previewHotspotClass(
                  interactive,
                  "align-top text-[10px] sm:text-xs",
                )}
                tabIndex={interactive ? 0 : undefined}
                aria-label={
                  interactive ? `Edit line ${lineIndex + 1}` : undefined
                }
                onClick={() =>
                  fireNavigate(interactive, onNavigate, {
                    kind: "line",
                    index: lineIndex,
                  })
                }
                onKeyDown={(e) => {
                  if (!interactive) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fireNavigate(interactive, onNavigate, {
                      kind: "line",
                      index: lineIndex,
                    });
                  }
                }}
              >
                <td className="border-l border-r border-black p-1.5 text-center">
                  {row.no}
                </td>
                <td className="border-r border-black p-1.5 wrap-break-word align-top">
                  <div className="flex flex-col justify-between">
                    <div>
                      <p className="font-semibold">{row.description}</p>
                      {row.descriptionDetails?.trim() ? (
                        <p className="mt-0.5 whitespace-pre-wrap">
                          {row.descriptionDetails}
                        </p>
                      ) : null}
                      {row.note?.trim() ? (
                        <p className="mt-1.5 text-[10px] text-gray-700 whitespace-pre-wrap">
                          {row.note}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </td>
                <td className="border-r font-semibold border-black p-1.5 text-center">
                  {formatThb(row.quantity)}
                </td>
                <td className="border-r font-semibold border-black p-1.5 text-center wrap-break-word">
                  {row.unit}
                </td>
                <td className="border-r font-semibold border-black p-1.5 text-right tabular-nums">
                  {formatThb(row.unitPrice)}
                </td>
                <td className="border-r font-semibold border-black p-1.5 text-right tabular-nums">
                  {formatThb(row.amount)}
                </td>
              </tr>
            ))}
            <tr className="invoice-items-fill">
              <td className="border-l border-r border-black p-0 h-full" />
              <td className="invoice-ref-cell border-r border-black p-0 h-full align-bottom">
                {footerReferenceInvoice ? (
                  <p className="px-1.5 pb-2 text-[10px] font-medium text-gray-600">
                    Reference Invoice: {footerReferenceInvoice}
                  </p>
                ) : null}
              </td>
              <td className="border-r border-black p-0 h-full" />
              <td className="border-r border-black p-0 h-full" />
              <td className="border-r border-black p-0 h-full" />
              <td className="border-r border-black p-0 h-full" />
            </tr>
          </tbody>
        </table>
        </div>
        <table className="invoice-totals-table w-full table-fixed shrink-0 border-collapse">
          <colgroup>
            <col className="w-[7%]" />
            <col className="w-[41%]" />
            <col className="w-[10%]" />
            <col className="w-[10%]" />
            <col className="w-[16%]" />
            <col className="w-[16%]" />
          </colgroup>
          <tbody
            className={previewHotspotClass(
              interactive,
              "invoice-totals-tbody text-[10px]",
            )}
            role={interactive ? "button" : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={interactive ? "Edit totals and VAT" : undefined}
            onClick={() =>
              fireNavigate(interactive, onNavigate, { kind: "totals" })
            }
            onKeyDown={(e) => {
              if (!interactive) return;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fireNavigate(interactive, onNavigate, { kind: "totals" });
              }
            }}
          >
            <tr>
              <td
                colSpan={2}
                rowSpan={totalsRowSpan}
                className="invoice-baht-cell relative border-l border-t border-b border-black border-r-0 px-2 py-2.5 text-center align-middle font-bold text-[11px] leading-snug text-black"
              >
                <div className="invoice-baht-chip absolute top-0 left-0 flex h-[25px] w-full items-center justify-center border border-b border-r border-l-0 border-t-0 border-black bg-[#f2ab46]">
                  {thaiBahtText(grandTotal)}
                </div>
              </td>
              <td
                colSpan={3}
                className="border-t border-black px-2 py-[4px] text-right text-[11px] font-semibold leading-tight"
              >
                รวมเป็นเงิน / Sub Total(THB)
              </td>
              <td className="border border-black font-semibold px-2 py-[4px] text-right bg-[#f2ab46] text-[11px] font-semibold tabular-nums leading-tight">
                {formatThb(subtotal)}
              </td>
            </tr>

            {showDiscountRow ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-2 py-[4px] text-right text-[11px] font-semibold leading-tight"
                >
                  ส่วนลด / Discount
                </td>
                <td className="border-l font-semibold border-b border-r border-black px-2 py-[4px] text-right bg-white text-[11px] font-semibold tabular-nums leading-tight">
                  {formatThb(discountAppliedDisplay)}
                </td>
              </tr>
            ) : null}

            {showVatRow ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-2 py-[4px] text-right text-[11px] font-semibold leading-tight"
                >
                  จำนวนภาษีมูลค่าเพิ่ม / Vat {vatPercent}%
                </td>
                <td className="border-l font-semibold border-b border-r border-black px-2 py-[4px] text-right bg-white text-[11px] font-semibold tabular-nums leading-tight">
                  {formatThb(vatAmount)}
                </td>
              </tr>
            ) : null}

            <tr>
              <td
                colSpan={3}
                className="border-b border-black px-2 py-[4px] text-right text-[11px] font-semibold font-bold leading-tight"
              >
                จำนวนเงินรวมทั้งสิ้น / Grand Total (THB)
              </td>
              <td className="border font-semibold border-black px-2 py-[4px] text-right bg-[#f2ab46] text-[11px] font-semibold tabular-nums font-bold leading-tight">
                {formatThb(grandTotal)}
              </td>
            </tr>
          </tbody>
          {maintenanceBreakdown != null ? (
            <tbody className="invoice-maintenance-tbody text-[10px]">
              <tr>
                <td
                  colSpan={5}
                  className="border border-black px-2 sm:px-3 py-1 text-right"
                >
                  รวมค่าซ่อมบำรุง / Total maintenance work (THB)
                </td>
                <td className="border font-semibold border-black px-2 sm:px-3 py-1 text-right bg-slate-100 tabular-nums">
                  {formatThb(maintenanceBreakdown.totalMaintenanceThb)}
                </td>
              </tr>
              <tr>
                <td
                  colSpan={5}
                  className="border border-black px-2 sm:px-3 py-1 text-right"
                >
                  ส่วนที่องค์กรรับภาระ / Borne by management (THB)
                </td>
                <td className="border font-semibold border-black px-2 sm:px-3 py-1 text-right bg-slate-100 tabular-nums">
                  {formatThb(maintenanceBreakdown.adminPayThb)}
                </td>
              </tr>
              <tr>
                <td
                  className="border border-black px-2 sm:px-3 py-1.5 text-left text-[11px] font-semibold italic opacity-90"
                  colSpan={6}
                >
                  ยอดเรียกเก็บลูกค้าตาม &quot;Grand Total&quot; ด้านบน / Amount due from customer is the
                  grand total above.
                </td>
              </tr>
            </tbody>
          ) : null}
        </table>

        {/* Remarks & signature block */}
        <table className="invoice-footer-table w-full shrink-0 text-[10px] sm:text-xs border-collapse border border-black border-t-0">
          <tbody>
            <tr>
              {/* Left Column: Remarks & References */}
              <td className="w-[58%] sm:w-[69%] align-top p-2 sm:p-2.5 text-left text-[9px] sm:text-[11px] leading-snug">
                <div className="space-y-0.5">
                  {remarks.withholdingTaxNoteTh?.trim() ||
                  remarks.withholdingTaxNoteEn?.trim() ? (
                    <div
                      className={previewHotspotClass(interactive, "space-y-0.5 text-black")}
                      tabIndex={interactive ? 0 : undefined}
                      aria-label={interactive ? "Edit remarks section" : undefined}
                      onClick={() =>
                        fireNavigate(interactive, onNavigate, { kind: "remarks" })
                      }
                      onKeyDown={(e) => {
                        if (!interactive) return;
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          fireNavigate(interactive, onNavigate, { kind: "remarks" });
                        }
                      }}
                    >
                      {remarks.withholdingTaxNoteTh?.trim() ? (
                        <div className="font-semibold text-black">
                          {remarks.withholdingTaxNoteTh.trim()}
                        </div>
                      ) : null}
                      {remarks.withholdingTaxNoteEn?.trim() ? (
                        <div className="font-semibold text-black">
                          {remarks.withholdingTaxNoteEn.trim()}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                  {remarks.paymentInstructionTh?.trim() ? (
                    <div
                      className={previewHotspotClass(
                        interactive,
                        "text-black align-top whitespace-pre-wrap font-medium",
                      )}
                      tabIndex={interactive ? 0 : undefined}
                      aria-label={interactive ? "Edit remarks section" : undefined}
                      onClick={() =>
                        fireNavigate(interactive, onNavigate, { kind: "remarks" })
                      }
                      onKeyDown={(e) => {
                        if (!interactive) return;
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          fireNavigate(interactive, onNavigate, { kind: "remarks" });
                        }
                      }}
                    >
                      {remarks.paymentInstructionTh.trim()}
                    </div>
                  ) : null}
                  {remarks.bankAccountDetails?.trim() ? (
                    <div
                      className={previewHotspotClass(
                        interactive,
                        "text-black align-top whitespace-pre-wrap font-medium",
                      )}
                      tabIndex={interactive ? 0 : undefined}
                      aria-label={interactive ? "Edit remarks section" : undefined}
                      onClick={() =>
                        fireNavigate(interactive, onNavigate, { kind: "remarks" })
                      }
                      onKeyDown={(e) => {
                        if (!interactive) return;
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          fireNavigate(interactive, onNavigate, { kind: "remarks" });
                        }
                      }}
                    >
                      {remarks.bankAccountDetails.trim()}
                    </div>
                  ) : null}
                </div>
              </td>

              {/* Right Column: Stamp & Signatory Block */}
              <td className="w-[42%] sm:w-[38%] align-top p-2 sm:p-3 text-right">
                <div
                  className={previewHotspotClass(
                    interactive,
                    "flex flex-col items-end",
                  )}
                  role={interactive ? "button" : undefined}
                  tabIndex={interactive ? 0 : undefined}
                  aria-label={interactive ? "Edit seller signature" : undefined}
                  onClick={() =>
                    fireNavigate(interactive, onNavigate, { kind: "seller" })
                  }
                  onKeyDown={(e) => {
                    if (!interactive) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fireNavigate(interactive, onNavigate, { kind: "seller" });
                    }
                  }}
                >
                  <div className="h-[75px] sm:h-[65px] w-full min-w-[120px] flex items-center justify-center gap-2">
                    {sellerStampSource ? (
                      sellerStampSource.startsWith("blob:") || sellerStampSource.startsWith("data:") ? (
                        <img
                          src={sellerStampSource}
                          alt="Stamp"
                          className="max-h-[70px] sm:max-h-[80px] max-w-[140px] object-contain"
                        />
                      ) : (
                        <LilyAuthenticatedFileImage
                          source={sellerStampSource}
                          alt="Stamp"
                          className="flex items-center justify-end"
                          imgClassName="max-h-[70px] sm:max-h-[80px] max-w-[140px] object-contain"
                          minHeightClass="min-h-10"
                        />
                      )
                    ) : null}
                  </div>
                  {sellerSignatureSource ? (
                    <div className="mt-1 flex w-full min-w-[120px] items-center justify-center">
                      {sellerSignatureSource.startsWith("blob:") ||
                      sellerSignatureSource.startsWith("data:") ? (
                        <img
                          src={sellerSignatureSource}
                          alt="Authorized signature"
                          className="max-h-[48px] sm:max-h-[56px] max-w-[160px] object-contain"
                        />
                      ) : (
                        <LilyAuthenticatedFileImage
                          source={sellerSignatureSource}
                          alt="Authorized signature"
                          className="flex items-center justify-end"
                          imgClassName="max-h-[48px] sm:max-h-[56px] max-w-[160px] object-contain"
                          minHeightClass="min-h-8"
                        />
                      )}
                    </div>
                  ) : null}
                  {seller.signatoryName?.trim() ? (
                    <p className="mt-1 w-full text-center font-semibold text-[10px] text-black whitespace-pre-line">
                      {seller.signatoryName.trim()}
                    </p>
                  ) : null}
                  {seller.signatoryNameEn?.trim() ? (
                    <p className="text-[10px] w-full font-semibold text-black text-center mt-0.5 whitespace-pre-line">
                      {seller.signatoryNameEn.trim()}
                    </p>
                  ) : null}
                </div>
              </td>
            </tr>

            {showSignatureRow ? (
              <tr
                className={previewHotspotClass(interactive)}
                tabIndex={interactive ? 0 : undefined}
                aria-label={
                  interactive ? "Edit signature dates" : undefined
                }
                onClick={() =>
                  fireNavigate(interactive, onNavigate, { kind: "signatures" })
                }
                onKeyDown={(e) => {
                  if (!interactive) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fireNavigate(interactive, onNavigate, {
                      kind: "signatures",
                    });
                  }
                }}
              >
                <td
                  colSpan={2}
                  className="relative border-gray-300 border-x-black border-b-black px-2 sm:px-3 text-left align-top"
                >
                  <div
                    className={cn(
                      "grid pt-4 gap-1 text-[10px] text-gray-600",
                      showReceivedBy
                        ? "grid-cols-4 invoice-signatures-grid-4"
                        : "grid-cols-3 invoice-signatures-grid-3",
                    )}
                  >
                    <div className="invoice-sig-col flex flex-col justify-end items-center text-center text-black">
                      <span className="flex h-10 w-full items-center justify-center" aria-hidden />
                      <span className="uppercase tracking-wide text-[9px]">CUSTOMER</span>
                      <div className="invoice-sig-date-wrap relative pt-3">
                        <span className="invoice-sig-date-value absolute inset-x-0 top-1 text-[10px]">
                          {signatures.customerDate?.trim() || ""}
                        </span>
                        <span className="mt-0.5 text-[10px]">
                          วันที่ ...................................
                        </span>
                      </div>
                    </div>
                    {showReceivedBy ? (
                      <div className="invoice-sig-col flex flex-col justify-end items-center text-center wrap-break-word text-black">
                        <span className="flex h-10 w-full items-center justify-center" aria-hidden />
                        <span className="font-semibold uppercase tracking-wide text-[9px]">RECEIVED BY</span>
                        <span className="mt-0.5 text-[10px]">
                          วันที่{" "}
                          {signatures.receivedByDate?.trim()
                            ? formatReceivedAtFromIso(signatures.receivedByDate)
                            : hasApiReceivedByContent && receivedByFromApi?.atIso
                              ? formatReceivedAtFromIso(receivedByFromApi.atIso)
                              : "...................."}
                        </span>
                      </div>
                    ) : null}
                    <div className="invoice-sig-col flex flex-col justify-end items-center text-center text-black">
                      <InvoiceFooterRoleImage
                        source={signatures.accountantSignatureImageUrl}
                        alt="Accountant signature"
                      />
                      <span className="uppercase tracking-wide text-[9px]">ACCOUNTANT</span>
                      <div className="invoice-sig-date-wrap relative pt-3">
                        <span className="invoice-sig-date-value absolute inset-x-0 top-1 text-[10px]">
                          {signatures.accountantDate?.trim() || ""}
                        </span>
                        <span className="mt-0.5 text-[10px]">
                          วันที่ ...................................
                        </span>
                      </div>
                    </div>
                    <div className="invoice-sig-col flex flex-col justify-end items-center text-center text-black">
                      <InvoiceFooterRoleImage
                        source={signatures.approvedBySignatureImageUrl}
                        alt="Approved by signature"
                      />
                      <span className="uppercase tracking-wide text-[9px]">APPROVED BY</span>
                      <div className="invoice-sig-date-wrap relative pt-3">
                        <span className="invoice-sig-date-value absolute inset-x-0 top-1 text-[10px]">
                          {signatures.approvedByDate?.trim() || ""}
                        </span>
                        <span className="mt-0.5 text-[10px]">
                          วันที่ ...................................
                        </span>
                      </div>
                    </div>
                  </div>
                </td>
              </tr>
            ) : null}
            <tr>
              <td
                colSpan={2}
                className="invoice-bottom-center-label relative border-x border-b border-black py-0 text-center text-[9px] uppercase leading-none text-black select-none"
              >
                {isReceiptDoc ? "TAX INVOICE / RECEIPT" : "INVOICE"}
                <span className="invoice-template-rev pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-normal normal-case tracking-normal text-black">
                  {templateRevisionText}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
