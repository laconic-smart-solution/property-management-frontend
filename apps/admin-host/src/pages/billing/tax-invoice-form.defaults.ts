import { todayDmyString } from "@repo/ui";
import type { TaxInvoiceFormValues } from "./tax-invoice-form.schema";
import { suggestTaxInvoiceNumber } from "./tax-invoice-number";

export function getTaxInvoiceFormDefaults(overrides?: {
  linkedBookingReference?: string | null;
  linkedBookingId?: string | null;
}): TaxInvoiceFormValues {
  const linkedBookingReference = overrides?.linkedBookingReference?.trim() || "";
  const linkedBookingId = overrides?.linkedBookingId?.trim() || "";
  const documentDate = todayDmyString();

  return {
    seller: {
      logoUrl: "",
      companyName: "",
      address: "",
      phone: "",
      email: "",
      taxId: "",
      stampImageUrl: "",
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
