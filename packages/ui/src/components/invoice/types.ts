export interface TaxInvoiceSellerData {
  companyName: string;
  taxId: string;
  address: string;
  phone?: string;
  email?: string;
  signatoryTitle?: string;
  signatoryName?: string;
  signatoryNameEn?: string;
  logoUrl?: string;
  stampImageUrl?: string;
  signatureImageUrl?: string;
}

export interface TaxInvoiceCustomerData {
  customerUserId?: number | null;
  name: string;
  taxId?: string;
  phone?: string;
  address?: string;
}

export interface TaxInvoiceDocumentData {
  documentTitleTh: string;
  documentTitleEn: string;
  documentDate: string;
  taxInvoiceNumber: string;
  dueDate?: string;
  documentLabel?: string;
  linkedBookingReference?: string;
  linkedBookingId?: string;
}

export interface TaxInvoiceLineItem {
  id: string;
  no: number;
  description: string;
  descriptionDetails?: string;
  note?: string;
  referenceInvoice?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  amount: number;
}

export type DiscountKind = "fixed" | "percent";

export interface TaxInvoiceTotalsData {
  discountKind: DiscountKind;
  discount: number;
  discountPercentage: number;
  /** When omitted, treated as `"yes"` for backward compatibility. */
  discountEnabled?: "yes" | "no";
  vatEnabled: "yes" | "no";
  vatPercent: number;
  subtotal: number;
  beforeVat: number;
  vatAmount: number;
  grandTotal: number;
  discountAppliedThb: number;
}

export interface TaxInvoiceRemarksData {
  withholdingTaxNoteTh?: string;
  withholdingTaxNoteEn?: string;
  paymentInstructionTh?: string;
  bankAccountDetails?: string;
}

export interface TaxInvoiceSignaturesData {
  customerDate?: string;
  accountantDate?: string;
  accountantSignatureImageUrl?: string;
  approvedByDate?: string;
  approvedBySignatureImageUrl?: string;
  receivedByDate?: string;
}

export interface TaxInvoiceFullData {
  seller: TaxInvoiceSellerData;
  customer: TaxInvoiceCustomerData;
  document: TaxInvoiceDocumentData;
  items: TaxInvoiceLineItem[];
  discountKind: DiscountKind;
  discount: number;
  discountPercentage: number;
  /** When omitted, treated as `"yes"` for backward compatibility. */
  discountEnabled?: "yes" | "no";
  vatEnabled: "yes" | "no";
  vatPercent: number;
  subtotal: number;
  beforeVat: number;
  vatAmount: number;
  grandTotal: number;
  remarks: TaxInvoiceRemarksData;
  signatures: TaxInvoiceSignaturesData;
  templateRevision?: string;
}

export type TaxInvoicePreviewNavTarget =
  | { kind: "seller" }
  | { kind: "customer" }
  | { kind: "document" }
  | { kind: "line"; index: number }
  | { kind: "totals" }
  | { kind: "remarks" }
  | { kind: "signatures" }
  | { kind: "template" };
