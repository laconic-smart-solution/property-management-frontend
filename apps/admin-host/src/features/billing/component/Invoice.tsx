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

function formatThb(n: number): string {
  return new Intl.NumberFormat("en-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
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
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.trim();
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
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
        <title>${title}</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 8mm;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            margin: 0;
            padding: 0;
            background: #fff;
            color: #000;
          }
          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          #${elementId} {
            width: 100% !important;
            max-width: 100% !important;
            box-shadow: none !important;
            border: none !important;
            margin: 0 auto !important;
            padding: 10px 14px !important;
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
        ${Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
          .map((s) => s.outerHTML)
          .join("\n")}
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
  const discountAppliedDisplay = computeTaxInvoiceDiscountAppliedThb(
    computeItemsSubtotal(lines),
    {
      discount: data.discount,
      discountKind: data.discountKind ?? "fixed",
      discountPercentage: data.discountPercentage ?? 0,
    },
  );
  const padRows = Math.max(0, minLineRows - lines.length);
  const docTitle =
    doc.documentTitleEn?.trim() || doc.documentTitleTh?.trim() || "TAX INVOICE";
  const isReceiptDoc = isReceiptDocumentTitle(doc.documentTitleEn);
  const useApiReceivedBy = receivedByFromApi != null;
  const hasApiReceivedByContent = useApiReceivedBy
    ? Boolean(
        (receivedByFromApi.userId != null && receivedByFromApi.userId > 0) ||
        receivedByFromApi.userName?.trim() ||
        receivedByFromApi.userEmail?.trim() ||
        receivedByFromApi.atIso?.trim(),
      )
    : false;
  const showSignatureReceivedByDate =
    isReceiptDoc &&
    Boolean(signatures.receivedByDate?.trim()) &&
    !useApiReceivedBy;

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

  const sellerLogoSource = fileLogoUrl || seller.logoUrl?.trim() || "";
  const sellerStampSource = fileStampUrl || seller.stampImageUrl?.trim() || "";

  return (
    <div
      id={id}
      className={cn(
        "bg-white text-[12px] leading-tight text-black shadow-md p-5 border-black",
        embedded ? "min-h-0 py-4" : "min-h-0 py-4 sm:py-5",
        "w-full max-w-[800px] mx-auto",
        className,
      )}
    >
      {/* Header */}
      <div
        className={previewHotspotClass(interactive, "text-center py-4 border-b border-black px-2")}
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
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-between py-3  sm:gap-4">
        <div
          className={previewHotspotClass(interactive, "min-w-0 text-right text-[11px] sm:text-xs")}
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
          <p className="flex items-center gap-2">
            <b className="w-30">CUSTOMER NAME:</b> <span>{customer.name}</span>
          </p>
          <p className="flex items-center gap-2">
            <b className="w-30">TAX ID:</b>{" "}
            <span>{formatThaiTaxIdDisplay(customer.taxId) || "—"}</span>
          </p>

          <p className="flex items-center gap-2">
            <b className="w-30">PHONE:</b> <span>{customer.phone?.trim()}</span>
          </p>
          <p className="flex items-center gap-2">
            <b className="w-30">ADDRESS:</b> <span>{customer.address}</span>
          </p>
        </div>
        <div
          className={previewHotspotClass(interactive, "shrink-0 text-right text-[11px] sm:text-xs")}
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
          <p className="font-bold uppercase">{docTitle}</p>
          <p className="flex items-center gap-2">
            <b className="w-30">DATE:</b> <span>{doc.documentDate}</span>
          </p>
          <p className="flex items-center gap-2">
            <b className="w-30">
              {isReceiptDoc ? "TAX INVOICE NO:" : "INVOICE NO:"}
            </b>{" "}
            <span>{doc.taxInvoiceNumber}</span>
          </p>
          {doc.dueDate?.trim() ? (
            <p className="flex items-center gap-2">
              <b className="w-30">DUE DATE:</b> <span>{doc.dueDate.trim()}</span>
            </p>
          ) : null}
          {doc.documentLabel?.trim() ? (
            <p className="mt-0.5 text-[10px] opacity-90">
              {doc.documentLabel.trim()}
            </p>
          ) : null}
        </div>
      </div>

      <div className="">
        <table
          className={cn(
            "w-full",
            embedded ? "h-40 sm:h-44" : "h-[200px] sm:h-[220px]",
          )}
        >
          <thead>
            <tr className="bg-orange-300 border-black text-center text-[10px] sm:text-xs">
              <th className="border border-black p-1.5 w-[32px] sm:w-10">
                No.
              </th>
              <th className="border border-black p-1.5">Details</th>
              <th className="border border-black p-1.5 w-[56px] sm:w-20">
                Qty
              </th>
              <th className="border border-black p-1.5 w-[56px] sm:w-20">
                Unit
              </th>
              <th className="border border-black p-1.5 w-[72px] sm:w-24">
                Unit Price
              </th>
              <th className="border border-black p-1.5 w-[72px] sm:w-24">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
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
                <td className="border border-black p-1.5 text-center">
                  {row.no}
                </td>
                <td className="border border-black p-1.5 wrap-break-word h-full align-top">
                  <div
                    className={cn(
                      "flex flex-col justify-between h-full",
                      lines.length <= 2 ? "min-h-[140px]" : "min-h-full",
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
                    {row.referenceInvoice?.trim() ? (
                      <p className="mt-auto pt-2 mb-2 sm:mb-2.5 text-[10px] text-gray-600 font-medium">
                        Reference Invoice: {row.referenceInvoice}
                      </p>
                    ) : null}
                  </div>
                </td>
                <td className="border border-black p-1.5 text-center">
                  {formatThb(row.quantity)}
                </td>
                <td className="border border-black p-1.5 text-center wrap-break-word">
                  {row.unit}
                </td>
                <td className="border border-black p-1.5 text-right font-mono">
                  {formatThb(row.unitPrice)}
                </td>
                <td className="border border-black p-1.5 text-right font-mono">
                  {formatThb(row.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <table
          className={previewHotspotClass(
            interactive,
            "text-[10px] w-full sm:text-xs border-collapse border-x shrink-0",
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
          <tbody>
            <tr>
              <td className="border-black border-x border-b"></td>
              <td className="  border-black px-2 sm:px-3 py-1 text-right w-[min(256px,45vw)]">
                ยอดรวม / Subtotal (THB)
              </td>
              <td className="border-x border-black px-2 sm:px-3 py-1 text-right w-[100px] sm:w-24 bg-orange-300 font-mono">
                {formatThb(subtotal)}
              </td>
            </tr>
            <tr>
              <td className="border-black border-l"></td>
              <td className=" border-black px-2 sm:px-3 py-1 text-right">
                ส่วนลด / Discount
              </td>
              <td className="border border-black px-2 sm:px-3 py-1 text-right bg-orange-300 font-mono">
                {formatThb(discountAppliedDisplay)}
              </td>
            </tr>
            <tr>
              <td className="border-black border-l"></td>
              <td className=" border-black px-2 sm:px-3 py-1 text-right">
                ก่อนภาษีมูลค่าเพิ่ม / Before VAT (THB)
              </td>
              <td className="border border-black px-2 sm:px-3 py-1 text-right bg-orange-300 font-mono">
                {formatThb(beforeVat)}
              </td>
            </tr>
            {vatEnabled === "yes" ? (
              <tr>
                <td className="border-black border-l"></td>
                <td className=" border-black px-2 sm:px-3 py-1 text-right">
                  ภาษีมูลค่าเพิ่ม / VAT {vatPercent}%
                </td>
                <td className="border border-black px-2 sm:px-3 py-1 text-right bg-orange-300 font-mono">
                  {formatThb(vatAmount)}
                </td>
              </tr>
            ) : null}
            <tr>
              <td className="border-black border-b border-l"></td>
              <td className="border-b border-black px-2 sm:px-3 py-1 text-right font-bold">
                ยอดรวมสุทธิ / Grand Total (THB)
              </td>
              <td className="border border-black px-2 sm:px-3 py-1 text-right bg-orange-300 font-mono font-bold">
                {formatThb(grandTotal)}
              </td>
            </tr>
          </tbody>
        </table>

        {maintenanceBreakdown != null ? (
          <table className="text-[10px] w-full sm:text-xs border-collapse border-x border-b border-black shrink-0">
            <tbody>
              <tr>
                <td className="border-black border-x border-b px-2 sm:px-3 py-1 text-right w-[min(256px,45vw)]">
                  รวมค่าซ่อมบำรุง / Total maintenance work (THB)
                </td>
                <td className="border-x border-black px-2 sm:px-3 py-1 text-right w-[100px] sm:w-24 bg-slate-100 font-mono">
                  {formatThb(maintenanceBreakdown.totalMaintenanceThb)}
                </td>
              </tr>
              <tr>
                <td className="border-black border-x border-b px-2 sm:px-3 py-1 text-right">
                  ส่วนที่องค์กรรับภาระ / Borne by management (THB)
                </td>
                <td className="border-x border-black px-2 sm:px-3 py-1 text-right bg-slate-100 font-mono">
                  {formatThb(maintenanceBreakdown.adminPayThb)}
                </td>
              </tr>
              <tr>
                <td
                  className="border-black border-x border-b px-2 sm:px-3 py-1.5 text-left text-[10px] italic opacity-90"
                  colSpan={2}
                >
                  ยอดเรียกเก็บลูกค้าตาม &quot;Grand Total&quot; ด้านบน / Amount due from customer is the
                  grand total above.
                </td>
              </tr>
            </tbody>
          </table>
        ) : null}

        {/* Remarks, booking, template & signature block — 2 balanced columns */}
        <table className="w-full text-[10px] sm:text-xs border-collapse border border-black border-t-0">
          <tbody>
            <tr>
              {/* Left Column: Remarks & References */}
              <td className="w-[58%] sm:w-[62%] align-top p-2 sm:p-3 text-left">
                <div className="space-y-1.5">
                  {remarks.withholdingTaxNoteTh?.trim() ||
                  remarks.withholdingTaxNoteEn?.trim() ? (
                    <div
                      className={previewHotspotClass(interactive)}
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
                      <span className="font-semibold">Remark: </span>
                      {remarks.withholdingTaxNoteTh?.trim()}
                      {remarks.withholdingTaxNoteTh?.trim() &&
                      remarks.withholdingTaxNoteEn?.trim()
                        ? " — "
                        : null}
                      {remarks.withholdingTaxNoteEn?.trim()}
                    </div>
                  ) : null}
                  {remarks.paymentInstructionTh?.trim() ? (
                    <div
                      className={previewHotspotClass(
                        interactive,
                        "text-gray-800 align-top whitespace-pre-wrap",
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
                      {remarks.paymentInstructionTh}
                    </div>
                  ) : null}
                  {remarks.bankAccountDetails?.trim() ? (
                    <div
                      className={previewHotspotClass(
                        interactive,
                        "text-gray-800 align-top whitespace-pre-wrap",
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
                      {remarks.bankAccountDetails}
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
                  <div className="h-[75px] sm:h-[85px] w-full min-w-[120px] flex items-center justify-end">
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
            <tr className="pointer-events-none select-none">
              <td colSpan={2} className="h-0 p-0 border-0">
                <div className="min-h-[25px] sm:min-h-[35px]" />
              </td>
            </tr>
            {signatures.customerDate ||
            hasApiReceivedByContent ||
            showSignatureReceivedByDate ||
            signatures.accountantDate ||
            signatures.approvedByDate ? (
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
                      isReceiptDoc ||
                        hasApiReceivedByContent ||
                        showSignatureReceivedByDate
                        ? "grid-cols-4 invoice-signatures-grid-4"
                        : "grid-cols-3 invoice-signatures-grid-3",
                    )}
                  >
                    {signatures.customerDate?.trim() ? (
                      <p className="flex flex-col justify-center items-center">
                        <span>Customer</span>{" "}
                        <span>{signatures.customerDate}</span>
                      </p>
                    ) : null}
                    {hasApiReceivedByContent && receivedByFromApi ? (
                      <p className="flex flex-col justify-center items-center text-center wrap-break-word">
                        <span>Received By</span>
                        {/* {receivedByFromApi.userName?.trim() ? (
                          <span className="font-medium">
                            {receivedByFromApi.userName.trim()}
                          </span>
                        ) : receivedByFromApi.userId != null &&
                          receivedByFromApi.userId > 0 ? (
                          <span className="font-medium tabular-nums">
                            User #{receivedByFromApi.userId}
                          </span>
                        ) : null}
                        {receivedByFromApi.userEmail?.trim() ? (
                          <span className="text-[9px] text-gray-700">
                            {receivedByFromApi.userEmail.trim()}
                          </span>
                        ) : null} */}
                        <span>
                          {formatReceivedAtFromIso(receivedByFromApi.atIso)}
                        </span>
                      </p>
                    ) : null}
                    {showSignatureReceivedByDate ? (
                      <p className="flex flex-col justify-center items-center">
                        <span>Received By</span>{" "}
                        <span>{signatures.receivedByDate}</span>
                      </p>
                    ) : null}
                    {signatures.accountantDate?.trim() ? (
                      <p className="flex flex-col justify-center items-center">
                        <span>Accountant</span>{" "}
                        <span>{signatures.accountantDate}</span>
                      </p>
                    ) : null}
                    {signatures.approvedByDate?.trim() ? (
                      <p className="flex flex-col justify-center items-center">
                        <span>Approved By</span>{" "}
                        <span>{signatures.approvedByDate}</span>
                      </p>
                    ) : null}
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
