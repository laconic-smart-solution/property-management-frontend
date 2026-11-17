import { useEffect, useMemo, useState } from "react";
import type { InvoiceFormValues } from "@/pages/billing/invoice-form.schema";
import type { TaxInvoiceFormValues } from "@/pages/billing/tax-invoice-form.schema";
import { LilyAuthenticatedFileImage } from "@/pages/billing/LilyAuthenticatedFileImage";
import { isReceiptDocumentTitle } from "@/pages/billing/tax-invoice-document-kind";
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

function splitHeaderTitle(name: string): { a: string; b: string } {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) {
    return { a: name, b: "" };
  }
  return { a: parts[0] ?? name, b: parts.slice(1).join(" ") };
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
  printFrame.style.right = "0";
  printFrame.style.bottom = "0";
  printFrame.style.width = "0px";
  printFrame.style.height = "0px";
  printFrame.style.border = "0";
  document.body.appendChild(printFrame);

  const frameDoc = printFrame.contentWindow?.document;
  if (!frameDoc) {
    window.print();
    return;
  }

  const title = documentTitle?.trim() || "Invoice";

  frameDoc.open();
  frameDoc.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="google" content="notranslate" />
        <title>${title}</title>
        ${Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
          .map((s) => s.outerHTML)
          .join("\n")}
        <style>
          @page {
            size: A4 portrait;
            margin: 6mm 8mm;
          }
          html, body {
            width: 100% !important;
            height: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #fff !important;
            color: #000 !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          }
          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          #${elementId}, .invoice-paper-sheet {
            width: 100% !important;
            max-width: 100% !important;
            min-height: 255mm !important;
            box-shadow: none !important;
            border: none !important;
            margin: 0 auto !important;
            padding: 0 !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            box-sizing: border-box !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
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
          .invoice-table-section {
            display: flex !important;
            flex-direction: column !important;
            flex: 1 1 auto !important;
            min-height: 0 !important;
          }
          .invoice-items-table {
            flex: 1 1 auto !important;
            height: 100% !important;
            min-height: 0 !important;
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
            height: 100% !important;
          }
          .invoice-items-table tbody.invoice-items-tbody td {
            vertical-align: top !important;
          }
          .invoice-items-table tbody.invoice-items-tbody td > div {
            min-height: 0 !important;
            height: 100% !important;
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
          .invoice-signature-spacer div {
            min-height: 12px !important;
            height: 12px !important;
          }
          .invoice-signatures-grid-3 {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
          }
          .invoice-signatures-grid-4 {
            display: grid !important;
            grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
          }
        </style>
      </head>
      <body>
        <div>
          ${previewEl.outerHTML}
        </div>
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
            }, 200);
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
    beforeVat,
    vatAmount,
    grandTotal,
    maintenanceBreakdown,
    remarks,
    signatures,
    templateRevision,
  } = data;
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
  const isReceiptDoc = isReceiptDocumentTitle(doc.documentTitleEn);
  const singleReferenceInvoice = useMemo(() => {
    for (let i = lines.length - 1; i >= 0; i--) {
      const ref = lines[i]?.referenceInvoice?.trim();
      if (ref && ref !== doc.taxInvoiceNumber) {
        return ref;
      }
    }
    return "";
  }, [lines, doc.taxInvoiceNumber]);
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

  const sellerLogoSource = fileLogoUrl || seller.logoUrl?.trim() || "";
  const sellerStampSource = fileStampUrl || seller.stampImageUrl?.trim() || "";
  const sellerSignatureSource =
    fileSignatureUrl || seller.signatureImageUrl?.trim() || "";

  return (
    <div
      id={id}
      translate="no"
      className={cn(
        "notranslate bg-white text-[12px] leading-tight text-black shadow-md p-5 border-black invoice-paper-sheet",
        embedded ? "min-h-0 py-4" : "min-h-0 py-4 sm:py-5",
        "w-full max-w-[800px] mx-auto",
        className,
      )}
    >
      {/* Header */}
      <div
        className={previewHotspotClass(interactive, "invoice-seller-header text-center py-4 border-b border-black px-2")}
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
          <div className="mb-2 flex justify-center">
            {sellerLogoSource.startsWith("blob:") || sellerLogoSource.startsWith("data:") ? (
              <img
                src={sellerLogoSource}
                alt={seller.companyName || "Logo"}
                className="max-h-14 sm:max-h-16 max-w-[220px] object-contain"
              />
            ) : (
              <LilyAuthenticatedFileImage
                source={sellerLogoSource}
                alt={seller.companyName || "Logo"}
                className="flex justify-center"
                imgClassName="max-h-14 sm:max-h-16 max-w-[220px] object-contain"
                minHeightClass="min-h-10"
              />
            )}
          </div>
        ) : null}
        <p className="font-bold text-base sm:text-lg text-black mt-1">{seller.companyName}</p>
        {seller.address?.trim() ? (
          <p className="text-xs sm:text-[13px] text-gray-800 leading-normal mt-0.5">{seller.address}</p>
        ) : null}
        {contactBits ? (
          <p className="text-xs sm:text-[13px] text-gray-800 leading-normal mt-0.5">{contactBits}</p>
        ) : null}
      </div>

      {/* Customer + Invoice info */}
      <div className="invoice-meta-header flex flex-col gap-2 sm:flex-row sm:justify-between py-3 sm:gap-4">
        <div
          className={previewHotspotClass(interactive, "min-w-0 max-w-[58%] text-left text-[11px] sm:text-xs space-y-1")}
          role={interactive ? "button" : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-label={interactive ? "Edit customer section" : undefined}
          onClick={() =>
            fireNavigate(interactive, onNavigate, { kind: "customer" })
          }
          onKeyDown={(e) => {
            if (!interactive) return;
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fireNavigate(interactive, onNavigate, { kind: "customer" });
            }
          }}
        >
          <div className="flex items-start gap-1.5">
            <b className="w-32 shrink-0">CUSTOMER NAME:</b>
            <span className="flex-1 min-w-0 break-words [overflow-wrap:anywhere]">{customer.name}</span>
          </div>
          <div className="flex items-start gap-1.5">
            <b className="w-32 shrink-0">TAX ID:</b>
            <span className="flex-1 min-w-0 break-words">{formatThaiTaxIdDisplay(customer.taxId) || "—"}</span>
          </div>
          <div className="flex items-start gap-1.5">
            <b className="w-32 shrink-0">PHONE:</b>
            <span className="flex-1 min-w-0 break-words">{customer.phone?.trim() || "—"}</span>
          </div>
          <div className="flex items-start gap-1.5">
            <b className="w-32 shrink-0">ADDRESS:</b>
            <span className="flex-1 min-w-0 break-words [overflow-wrap:anywhere] whitespace-pre-wrap">{customer.address || "—"}</span>
          </div>
        </div>
        <div
          className={previewHotspotClass(interactive, "shrink-0 text-right text-[11px] sm:text-xs space-y-1")}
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
          {docTitleTh ? (
            <p className="font-bold text-xs sm:text-sm text-black leading-tight">
              {docTitleTh}
            </p>
          ) : null}
          <p className="font-bold uppercase tracking-wider text-[11px] sm:text-xs text-black leading-tight">
            {docTitleEn}
          </p>
          <p>
            <b>DATE:</b> <span>{doc.documentDate}</span>
          </p>
          <p>
            <b>
              {isReceiptDoc ? "TAX INVOICE NO:" : "INVOICE NO:"}
            </b>{" "}
            <span>{doc.taxInvoiceNumber}</span>
          </p>
          {doc.dueDate?.trim() ? (
            <p>
              <b>DUE DATE:</b> <span>{doc.dueDate.trim()}</span>
            </p>
          ) : null}
          {doc.documentLabel?.trim() ? (
            <p className="mt-0.5 text-[10px] opacity-90">
              {doc.documentLabel.trim()}
            </p>
          ) : null}
        </div>
      </div>

      <div className="invoice-table-section">
        <table
          className={cn(
            "w-full invoice-items-table",
            embedded ? "h-40 sm:h-44" : "h-[200px] sm:h-[220px]",
          )}
        >
          <thead>
            <tr className="bg-orange-300 border-black text-center text-[10px] sm:text-xs">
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
                <td className="border-r border-black p-1.5 wrap-break-word h-full align-top">
                  <div
                    className={cn(
                      "flex flex-col justify-between h-full",
                      lines.length <= 2
                        ? "min-h-[140px]"
                        : lineIndex === lines.length - 1
                          ? "min-h-[80px]"
                          : "min-h-full",
                    )}
                  >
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
                    {lineIndex === lines.length - 1 &&
                    singleReferenceInvoice &&
                    isReceiptDoc ? (
                      <p className="mt-auto pt-2 mb-2 sm:mb-2.5 text-[10px] text-gray-600 font-medium">
                        Reference Invoice: {singleReferenceInvoice}
                      </p>
                    ) : null}
                  </div>
                </td>
                <td className="border-r border-black p-1.5 text-center">
                  {formatThb(row.quantity)}
                </td>
                <td className="border-r border-black p-1.5 text-center wrap-break-word">
                  {row.unit}
                </td>
                <td className="border-r border-black p-1.5 text-right font-mono">
                  {formatThb(row.unitPrice)}
                </td>
                <td className="border-r border-black p-1.5 text-right font-mono">
                  {formatThb(row.amount)}
                </td>
              </tr>
            ))}
          </tbody>
          <tbody
            className={previewHotspotClass(
              interactive,
              "invoice-totals-tbody text-[10px] sm:text-xs",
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
            {/* Row 1: Grand Total Thai Baht text in orange cell on left, Sub Total on right */}
            <tr>
              <td
                colSpan={2}
                className="border border-black bg-orange-300 p-1.5 sm:p-2 text-center align-middle font-bold text-[10px] sm:text-xs text-black"
              >
                {thaiBahtText(grandTotal)}
              </td>
              <td
                colSpan={3}
                className="px-2 sm:px-3 py-1 text-right font-medium border-t border-black border-r-0 border-b-0 border-l-0"
              >
                รวมเป็นเงิน / Sub Total(THB)
              </td>
              <td className="border-t border-l border-b border-black px-2 sm:px-3 py-1 text-right bg-orange-300 font-mono">
                {formatThb(subtotal)}
              </td>
            </tr>

            {/* Discount */}
            {discountEnabled === "yes" ? (
              <tr>
                <td
                  colSpan={5}
                  className="border-l border-black border-t-0 border-r-0 border-b-0 px-2 sm:px-3 py-1 text-right font-medium"
                >
                  ส่วนลด / Discount
                </td>
                <td className="border-l border-b border-black px-2 sm:px-3 py-1 text-right bg-white font-mono">
                  {formatThb(discountAppliedDisplay)}
                </td>
              </tr>
            ) : null}

            {/* Before VAT */}
            <tr>
              <td
                colSpan={5}
                className="border-l border-black border-t-0 border-r-0 border-b-0 px-2 sm:px-3 py-1 text-right font-medium"
              >
                ก่อนภาษีมูลค่าเพิ่ม / Before VAT (THB)
              </td>
              <td className="border-l border-b border-black px-2 sm:px-3 py-1 text-right bg-white font-mono">
                {formatThb(beforeVat)}
              </td>
            </tr>

            {/* VAT 7% */}
            {vatEnabled === "yes" ? (
              <tr>
                <td
                  colSpan={5}
                  className="border-l border-black border-t-0 border-r-0 border-b-0 px-2 sm:px-3 py-1 text-right font-medium"
                >
                  จำนวนภาษีมูลค่าเพิ่ม / Vat {vatPercent}%
                </td>
                <td className="border-l border-b border-black px-2 sm:px-3 py-1 text-right bg-white font-mono">
                  {formatThb(vatAmount)}
                </td>
              </tr>
            ) : null}

            {/* Grand Total */}
            <tr>
              <td
                colSpan={5}
                className="border-l border-b border-black border-t-0 border-r-0 px-2 sm:px-3 py-1 text-right font-bold"
              >
                จำนวนเงินรวมทั้งสิ้น / Grand Total (THB)
              </td>
              <td className="border-l border-b border-black px-2 sm:px-3 py-1 text-right bg-orange-300 font-mono font-bold">
                {formatThb(grandTotal)}
              </td>
            </tr>
          </tbody>
          {maintenanceBreakdown != null ? (
            <tbody className="invoice-maintenance-tbody text-[10px] sm:text-xs">
              <tr>
                <td
                  colSpan={5}
                  className="border border-black px-2 sm:px-3 py-1 text-right"
                >
                  รวมค่าซ่อมบำรุง / Total maintenance work (THB)
                </td>
                <td className="border border-black px-2 sm:px-3 py-1 text-right bg-slate-100 font-mono">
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
                <td className="border border-black px-2 sm:px-3 py-1 text-right bg-slate-100 font-mono">
                  {formatThb(maintenanceBreakdown.adminPayThb)}
                </td>
              </tr>
              <tr>
                <td
                  className="border border-black px-2 sm:px-3 py-1.5 text-left text-[10px] italic opacity-90"
                  colSpan={6}
                >
                  ยอดเรียกเก็บลูกค้าตาม &quot;Grand Total&quot; ด้านบน / Amount due from customer is the
                  grand total above.
                </td>
              </tr>
            </tbody>
          ) : null}
        </table>

        {/* Remarks, booking, template & signature block — 2 balanced columns */}
        <table className="invoice-footer-table w-full text-[10px] sm:text-xs border-collapse border border-black border-t-0">
          <tbody>
            <tr>
              {/* Left Column: Remarks & References */}
              <td className="w-[58%] sm:w-[62%] align-top p-2 sm:p-2.5 text-left text-[9px] sm:text-[9.5px] leading-snug">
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
                  {doc.linkedBookingReference?.trim() ||
                  doc.linkedBookingId?.trim() ? (
                    <div
                      className={previewHotspotClass(
                        interactive,
                        "text-gray-600",
                      )}
                      tabIndex={interactive ? 0 : undefined}
                      aria-label={
                        interactive ? "Edit document references" : undefined
                      }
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
                      {doc.linkedBookingReference?.trim() ? (
                        <>Booking ref: {doc.linkedBookingReference}</>
                      ) : null}
                      {doc.linkedBookingId?.trim() ? (
                        <>
                          {doc.linkedBookingReference?.trim() ? " · " : null}Booking
                          id: {doc.linkedBookingId}
                        </>
                      ) : null}
                    </div>
                  ) : null}
                  {templateRevision?.trim() ? (
                    <div
                      className={previewHotspotClass(
                        interactive,
                        "text-gray-500",
                      )}
                      tabIndex={interactive ? 0 : undefined}
                      aria-label={
                        interactive ? "Edit template revision" : undefined
                      }
                      onClick={() =>
                        fireNavigate(interactive, onNavigate, { kind: "template" })
                      }
                      onKeyDown={(e) => {
                        if (!interactive) return;
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          fireNavigate(interactive, onNavigate, { kind: "template" });
                        }
                      }}
                    >
                      Template {templateRevision.trim()}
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
                  <div className="h-[75px] sm:h-[85px] w-full min-w-[120px] flex items-center justify-end gap-2">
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
                    <div className="mt-1 flex w-full min-w-[120px] items-center justify-end">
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
                  {seller.signatoryTitle?.trim() ? (
                    <p className="mt-1 text-center text-[10px] sm:text-xs ml-auto text-gray-800">
                      {seller.signatoryTitle.trim()}
                    </p>
                  ) : null}
                  {seller.signatoryName ? (
                    <p className="text-[10px] text-black mt-0.5 ml-auto whitespace-pre-line">
                      {seller.signatoryName}
                    </p>
                  ) : null}
                  {seller.signatoryNameEn ? (
                    <p className="text-[10px] text-black mt-0.5 ml-auto whitespace-pre-line">
                      {seller.signatoryNameEn}
                    </p>
                  ) : null}
                </div>
              </td>
            </tr>

            {/* Space reservation above signatures row */}
            <tr className="pointer-events-none select-none invoice-signature-spacer">
              <td colSpan={2} className="h-0 p-0 border-0">
                <div className="min-h-[16px] sm:min-h-[22px]" />
              </td>
            </tr>
            {signatures.customerDate ||
            showReceivedBy ||
            signatures.accountantDate ||
            signatures.approvedByDate ||
            signatures.accountantSignatureImageUrl?.trim() ||
            signatures.approvedBySignatureImageUrl?.trim() ? (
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
                  className=" border-gray-300 border-x-black border-b-black px-2 py-2 sm:px-3 text-left align-top"
                >
                  <div
                    className={cn(
                      "grid pt-4 gap-1 text-[10px] text-gray-600",
                      showReceivedBy
                        ? "grid-cols-4 invoice-signatures-grid-4"
                        : "grid-cols-3 invoice-signatures-grid-3",
                    )}
                  >
                    <p className="flex flex-col justify-center items-center text-center">
                      <span className="flex h-10 w-full items-center justify-center" aria-hidden />
                      <span>Customer</span>{" "}
                      <span className="min-h-[14px]">{signatures.customerDate?.trim() || ""}</span>
                      <span className="text-gray-400 font-mono text-[9px] tracking-wider select-none leading-none mt-0.5">
                        วันที่ ....................
                      </span>
                    </p>
                    {showReceivedBy ? (
                      <p className="flex flex-col justify-center items-center text-center wrap-break-word">
                        <span className="flex h-10 w-full items-center justify-center" aria-hidden />
                        <span>Received by</span>{" "}
                        <span className="min-h-[14px]">
                          {signatures.receivedByDate?.trim()
                            ? formatReceivedAtFromIso(signatures.receivedByDate)
                            : hasApiReceivedByContent && receivedByFromApi?.atIso
                              ? formatReceivedAtFromIso(receivedByFromApi.atIso)
                              : ""}
                        </span>
                        <span className="text-gray-400 font-mono text-[9px] tracking-wider select-none leading-none mt-0.5">
                          วันที่ ....................
                        </span>
                      </p>
                    ) : null}
                    <p className="flex flex-col justify-center items-center text-center">
                      <InvoiceFooterRoleImage
                        source={signatures.accountantSignatureImageUrl}
                        alt="Accountant signature"
                      />
                      <span>Accountant</span>{" "}
                      <span className="min-h-[14px]">{signatures.accountantDate?.trim() || ""}</span>
                      <span className="text-gray-400 font-mono text-[9px] tracking-wider select-none leading-none mt-0.5">
                        วันที่ ....................
                      </span>
                    </p>
                    <p className="flex flex-col justify-center items-center text-center">
                      <InvoiceFooterRoleImage
                        source={signatures.approvedBySignatureImageUrl}
                        alt="Approved by signature"
                      />
                      <span>Approved by</span>{" "}
                      <span className="min-h-[14px]">{signatures.approvedByDate?.trim() || ""}</span>
                      <span className="text-gray-400 font-mono text-[9px] tracking-wider select-none leading-none mt-0.5">
                        วันที่ ....................
                      </span>
                    </p>
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <div className="invoice-bottom-center-label text-center pt-2 pb-0.5 text-[9px] font-semibold text-gray-500 tracking-wider select-none">
        {isReceiptDoc ? "Tax Invoice / Receipt" : "Invoice"}
      </div>
    </div>
  );
}
