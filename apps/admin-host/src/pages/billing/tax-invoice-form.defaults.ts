import { todayDmyString } from "@repo/ui";
import type { TaxInvoiceFormValues } from "./tax-invoice-form.schema";
import { suggestReceiptNumber } from "./tax-invoice-number";
import type { TaxInvoiceEntityType } from "./tax-invoice-entity";
import {
  type TaxInvoiceDocumentKind,
  taxInvoiceTitlesForKind,
} from "./tax-invoice-document-kind";
import { DEFAULT_INVOICE_TEMPLATE_REVISION } from "./invoice-template-revision";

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
      signatureImageUrl: "",
      signatureFile: null,
      signatoryTitle: "",
      signatoryName: "ในนามของบริษัท ซีนิคฮับ จำกัด",
      signatoryNameEn: "In the name of Zenichub Co., Ltd",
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
      taxInvoiceNumber: suggestReceiptNumber({
        documentDateDmy: documentDate,
        linkedBookingId: linkedBookingId || undefined,
      }),
      documentLabel: "",
      linkedBookingReference: linkedBookingReference || undefined,
      linkedBookingId: linkedBookingId || undefined,
    },
    items: [
      {
        no: 1,
        description: "",
        descriptionDetails: "",
        note: "",
        referenceInvoice: "",
        quantity: 1,
        unit: "Pack",
        unitPrice: 0,
        amount: 0,
      },
    ],
    discount: 0,
    discountKind: "fixed",
    discountPercentage: 0,
    discountEnabled: "no",
    vatEnabled: "yes",
    vatPercent: 7,
    subtotal: 0,
    beforeVat: 0,
    vatAmount: 0,
    grandTotal: 0,
    maintenanceBreakdown: undefined,
    remarks: {
      withholdingTaxNoteTh:
        "หมายเหตุ : บริษัทได้รับการยกเว้นหักภาษี ณ ที่จ่าย 3% ตามเลขที่บัตรส่งเสริม 68-0755-2-00-5-0",
      withholdingTaxNoteEn:
        "Remark : Please do not withhold Tax 3% - Tax exemption by BOI No. 68-0755-2-00-5-0",
      paymentInstructionTh: "กรุณาโอนเงินเข้าบัญชีในนาม บจก. ซีนิคฮับ",
      bankAccountDetails:
        "บัญชีออมทรัพย์ ธ.กสิกรไทย สาขาถนนรัชดาภิเษก(สุขุมวิท-พระราม4) เลขที่บัญชี 212-8-05026-7",
    },
    signatures: {
      customerDate: "",
      receivedByDate: documentKind === "receipt" ? documentDate : "",
      accountantDate: documentDate,
      accountantSignatureImageUrl: "",
      approvedByDate: documentDate,
      approvedBySignatureImageUrl: "",
    },
    templateRevision: DEFAULT_INVOICE_TEMPLATE_REVISION,
  };
}
