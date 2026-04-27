import { todayDmyString } from "@repo/ui";
import type { TaxInvoiceFormValues } from "./tax-invoice-form.schema";
import { suggestTaxInvoiceNumber } from "./tax-invoice-number";
import type { TaxInvoiceEntityType } from "./tax-invoice-entity";

export function getTaxInvoiceFormDefaults(overrides?: {
  linkedBookingReference?: string | null;
  linkedBookingId?: string | null;
  entityType?: TaxInvoiceEntityType;
  /** Omit or ≤0 when the user must choose an entity in the form. */
  entityId?: number;
}): TaxInvoiceFormValues {
  const linkedBookingReference = overrides?.linkedBookingReference?.trim() || "";
  const linkedBookingId = overrides?.linkedBookingId?.trim() || "";
  const documentDate = todayDmyString();
  const entityType = overrides?.entityType ?? "CUSTOMER_BOOKING";
  const entityId =
    overrides?.entityId != null && overrides.entityId > 0 ? overrides.entityId : 0;

  return {
    entityType,
    entityId,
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
      signatoryName: "",
      signatoryNameEn: "",
    },
    customer: {
      name: "",
      taxId: "",
      address: "",
      phone: "",
      customerUserId: undefined,
    },
    document: {
      documentTitleTh: "ต้นฉบับใบกำกับภาษี/ใบเสร็จรับเงิน",
      documentTitleEn: "ORIGINAL TAX INVOICE/RECEIPT",
      documentDate,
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
    vatPercent: 7,
    subtotal: 0,
    beforeVat: 0,
    vatAmount: 0,
    grandTotal: 0,
    remarks: {
      withholdingTaxNoteTh: "",
      withholdingTaxNoteEn: "",
      paymentInstructionTh: "",
      bankAccountDetails: "",
    },
    signatures: {
      customerDate: "",
      receivedByDate: "",
      accountantDate: "",
      approvedByDate: "",
      approvedBySignatureUrl: "",
    },
    templateRevision: "",
  };
}
