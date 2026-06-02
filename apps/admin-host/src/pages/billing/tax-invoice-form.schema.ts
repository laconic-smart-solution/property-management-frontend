import { z } from "zod";
import { isReceiptDocumentTitle } from "./tax-invoice-document-kind";

const thaiTaxIdRequired = z
  .string()
  .regex(/^\d{13}$/, { message: "Thai tax ID must be exactly 13 digits" });

/** Buyer tax ID: omit or 13 digits (non-digits ignored when checking length). */
const thaiTaxIdOptionalCustomer = z.string().refine(
  (val) => {
    const d = val.replace(/\D/g, "");
    return d.length === 0 || d.length === 13;
  },
  { message: "Thai tax ID must be empty or exactly 13 digits" },
);

const dmy = z
  .string()
  .regex(/^\d{2}\/\d{2}\/\d{4}$/, { message: "Use DD/MM/YYYY" });

export const INVOICE_UNIT_OPTIONS = [
  { value: "Pack", label: "Pack" },
  { value: "Hour", label: "Hour" },
  { value: "Day", label: "Day" },
  { value: "Month", label: "Month" },
  { value: "Piece", label: "Piece" },
  { value: "Sq.m.", label: "Sq.m." },
  { value: "Unit", label: "Unit" },
  { value: "Service", label: "Service" },
  { value: "Trip", label: "Trip" },
] as const;

const lineItemSchema = z.object({
  no: z.coerce.number().int().min(1),
  description: z.string().min(1, "Description is required"),
  descriptionDetails: z.string().optional(),
  note: z.string().optional(),
  referenceInvoice: z.string().optional(),
  quantity: z.coerce.number().min(0.01, "Quantity must be greater than 0"),
  unit: z.string().min(1, "Select a unit"),
  unitPrice: z.coerce.number().finite("Enter a valid unit price"),
  amount: z.coerce.number().finite("Enter a valid amount"),
});

const sellerSchema = z.object({
  logoUrl: z.string().optional(),
  logoFile: z.instanceof(File).nullable().optional(),
  companyName: z.string().min(1, "Company name is required"),
  address: z.string().min(1, "Address is required"),
  phone: z.string().optional(),
  email: z.union([z.literal(""), z.string().email("Invalid email")]),
  taxId: thaiTaxIdRequired,
  stampImageUrl: z.string().optional(),
  stampFile: z.instanceof(File).nullable().optional(),
  signatoryName: z.string().min(1, "Signatory (TH) is required"),
  signatoryNameEn: z.string().optional(),
});

/** Matches Lily {@code POST /tax-invoices/submit} validation (draft save still posts partial JSON without client checks). */
const customerSchema = z.object({
  name: z.string().min(1, "Customer / legal name is required"),
  taxId: thaiTaxIdOptionalCustomer,
  address: z.string().min(1, "Address is required"),
  phone: z.string().optional(),
  /** Lily `user.id` — persisted as `customer_user_id` on the tax invoice. */
  customerUserId: z.coerce
    .number({ message: "Select a customer user" })
    .int()
    .positive({ message: "Select a customer user" }),
});

const documentSchema = z.object({
  documentTitleTh: z.string().min(1, "Thai document title is required"),
  documentTitleEn: z.string().min(1, "English document title is required"),
  documentDate: dmy,
  taxInvoiceNumber: z.string().min(1, "Tax invoice number is required"),
  documentLabel: z.string().optional(),
  linkedBookingReference: z.string().optional(),
  linkedBookingId: z.string().optional(),
});

const remarksSchema = z.object({
  withholdingTaxNoteTh: z
    .string()
    .min(1, "Withholding tax note (Thai) is required"),
  withholdingTaxNoteEn: z
    .string()
    .min(1, "Withholding tax note (English) is required"),
  paymentInstructionTh: z
    .string()
    .min(1, "Payment instruction (Thai) is required"),
  bankAccountDetails: z.string().min(1, "Bank account details are required"),
});

const signaturesSchema = z.object({
  customerDate: dmy,
  /** Empty when document is invoice-only (no “Received by” on combined invoice & receipt). */
  receivedByDate: z.union([z.literal(""), dmy]).optional(),
  accountantDate: dmy,
  approvedByDate: dmy,
});

const maintenanceBreakdownSchema = z.object({
  totalMaintenanceThb: z.coerce.number().min(0),
  adminPayThb: z.coerce.number().min(0),
});

const taxInvoiceFormBaseSchema = z.object({
  /** Polymorphic link sent on draft/submit (`TaxInvoiceDraftSaveRequest`). */
  entityType: z.enum([
    "CUSTOMER_BOOKING",
    "SERVICE_OFFER",
    "SERVICE_CONTRACT",
    "RENTAL_CONTRACT",
    "MAINTENANCE_TICKET",
  ]),
  entityId: z.coerce
    .number()
    .int()
    .positive({ message: "Entity id must be a positive number" }),
  seller: sellerSchema,
  customer: customerSchema,
  document: documentSchema,
  items: z.array(lineItemSchema).min(1, "Add at least one line item"),
  /** Fixed THB amount when {@link discountKind} is {@code fixed}; synced to applied THB when {@code percent}. */
  discount: z.coerce.number().min(0),
  discountKind: z.enum(["fixed", "percent"]),
  /** Used when {@link discountKind} is {@code percent} (0–100). */
  discountPercentage: z.coerce.number().min(0).max(100),
  /** When `no`, VAT % is hidden and the VAT line is omitted from documents. */
  vatEnabled: z.enum(["yes", "no"]),
  vatPercent: z.coerce.number().min(0).max(100),
  /** Derived display; kept in form for the review step. */
  subtotal: z.coerce.number().min(0),
  beforeVat: z.coerce.number().min(0),
  vatAmount: z.coerce.number().min(0),
  grandTotal: z.coerce.number().min(0),
  /** Shown on maintenance invoices when Lily returns job total vs management share. */
  maintenanceBreakdown: maintenanceBreakdownSchema.optional(),
  remarks: remarksSchema,
  signatures: signaturesSchema,
  templateRevision: z.string().min(1, "Template revision is required"),
});

export const taxInvoiceFormSchema = taxInvoiceFormBaseSchema.superRefine((data, ctx) => {
  if (!isReceiptDocumentTitle(data.document.documentTitleEn)) {
    return;
  }
  const r = data.signatures.receivedByDate?.trim() ?? "";
  if (!dmy.safeParse(r).success) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["signatures", "receivedByDate"],
      message: "Received by date is required for invoice & receipt",
    });
  }
});

export type TaxInvoiceFormValues = z.infer<typeof taxInvoiceFormSchema>;
