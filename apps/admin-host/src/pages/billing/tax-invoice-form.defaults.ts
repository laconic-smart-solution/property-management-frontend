import { todayDmyString } from "@repo/ui";
import type { TaxInvoiceFormValues } from "./tax-invoice-form.schema";
import { suggestTaxInvoiceNumber } from "./tax-invoice-number";
import type { TaxInvoiceEntityType } from "./tax-invoice-entity";
import {
  type TaxInvoiceDocumentKind,
  taxInvoiceTitlesForKind,
} from "./tax-invoice-document-kind";

export function getTaxInvoiceFormDefaults(overrides?: {
  linkedBookingReference?: string | null;
  linkedBookingId?: string | null;
  entityType?: TaxInvoiceEntityType;
  /** Omit or ≤0 when the user must choose an entity in the form. */
  entityId?: number;
  /** Invoice-only vs combined invoice & receipt (sets fixed document titles). */
  documentKind?: TaxInvoiceDocumentKind;
}): TaxInvoiceFormValues {
  const linkedBookingReference =
    overrides?.linkedBookingReference?.trim() || "";
  const linkedBookingId = overrides?.linkedBookingId?.trim() || "";
  const documentDate = todayDmyString();
  const entityType = overrides?.entityType;
  const entityId =
    overrides?.entityId != null && overrides.entityId > 0
      ? overrides.entityId
      : undefined;
  const documentKind: TaxInvoiceDocumentKind = overrides?.documentKind ?? "invoice";
  const docTitles = taxInvoiceTitlesForKind(documentKind);

  return {
    ...(entityType != null ? { entityType } : {}),
    ...(entityId != null ? { entityId } : {}),
    seller: {
      logoUrl: "",
      logoFile: null,
      companyName: "",
      address: "",
      phone: "",
      email: "",
      taxId: "",
      stampImageUrl: "",
      stampFile: null,
      signatoryTitle: "Authorized signature",
      signatoryName: "",
      signatoryNameEn: "",
    },
    customer: {
      name: "",
      taxId: "",
      address: "",
      phone: "",
      customerUserId: 0,
    },
    document: {
      documentTitleTh: docTitles.documentTitleTh,
      documentTitleEn: docTitles.documentTitleEn,
      documentDate,
      dueDate: "",
      taxInvoiceNumber: suggestTaxInvoiceNumber({
        documentDateDmy: documentDate,
        linkedBookingId: linkedBookingId || undefined,
      }),
      documentLabel: "Tax Invoice / Receipt",
      linkedBookingReference: linkedBookingReference || undefined,
      linkedBookingId: linkedBookingId || undefined,
    },
    items: [
      {
        no: 1,
        description: "",
        descriptionDetails: "",
        note: "",
        referenceInvoice: linkedBookingReference
          ? `Reference booking ${linkedBookingReference}`
          : "",
        quantity: 1,
        unit: "Pack",
        unitPrice: 0,
        amount: 0,
      },
    ],
    discount: 0,
    discountKind: "fixed",
    discountPercentage: 0,
    vatEnabled: "yes",
    vatPercent: 7,
    subtotal: 0,
    beforeVat: 0,
    vatAmount: 0,
    grandTotal: 0,
    maintenanceBreakdown: undefined,
    remarks: {
      withholdingTaxNoteTh: "หักภาษี ณ ที่จ่าย 3% ตามมาตราที่เกี่ยวข้อง",
      withholdingTaxNoteEn: "Withholding tax 3% per applicable Section.",
      paymentInstructionTh: "ชำระภายใน 15 วันนับจากวันที่ใบกำกับภาษี",
      bankAccountDetails:
        "Bank name, branch, account name, account number (replace with your registered details).",
    },
    signatures: {
      customerDate: documentDate,
      receivedByDate: documentKind === "receipt" ? documentDate : "",
      accountantDate: documentDate,
      approvedByDate: documentDate,
    },
    templateRevision: "22-12-17",
  };
}
