import { z } from "zod";
import { resolveInvoiceTemplateRevision } from "./invoice-template-revision";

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

export const invoiceLineItemSchema = z.object({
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

export const invoiceSellerSchema = z.object({
  logoUrl: z.string().optional(),
  logoFile: z.instanceof(File).nullable().optional(),
  companyName: z.string().min(1, "Company name is required"),
  address: z.string().min(1, "Address is required"),
  phone: z.string().optional(),
  email: z.union([z.literal(""), z.string().email("Invalid email")]),
  taxId: thaiTaxIdRequired,
  stampImageUrl: z.string().optional(),
  stampFile: z.instanceof(File).nullable().optional(),
  signatureImageUrl: z.string().optional(),
  signatureFile: z.instanceof(File).nullable().optional(),
  signatoryTitle: z.string().optional(),
  signatoryName: z.string().min(1, "Signatory (TH) is required"),
  signatoryNameEn: z.string().optional(),
});

export const invoiceCustomerSchema = z.object({
  name: z.string().min(1, "Customer / legal name is required"),
  taxId: thaiTaxIdOptionalCustomer,
  address: z.string().min(1, "Address is required"),
  phone: z.string().optional(),
  customerUserId: z.coerce
    .number({ message: "Select a customer user" })
    .int()
    .positive({ message: "Select a customer user" }),
});

export const invoiceDocumentSchema = z.object({
  documentTitleTh: z.string().min(1, "Thai document title is required"),
  documentTitleEn: z.string().min(1, "English document title is required"),
  documentDate: dmy,
  dueDate: z.union([z.literal(""), dmy]),
  taxInvoiceNumber: z.string().min(1, "Invoice number is required"),
  documentLabel: z.string().optional(),
  linkedBookingReference: z.string().optional(),
  linkedBookingId: z.string().optional(),
});

export const invoiceRemarksSchema = z.object({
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

export const invoiceSignaturesSchema = z.object({
  customerDate: z.union([z.literal(""), dmy]).optional(),
  receivedByDate: z.union([z.literal(""), dmy]).optional(),
  accountantDate: dmy,
  accountantSignatureImageUrl: z.string().optional(),
  approvedByDate: dmy,
  approvedBySignatureImageUrl: z.string().optional(),
});

export const invoiceMaintenanceBreakdownSchema = z.object({
  totalMaintenanceThb: z.coerce.number().min(0),
  adminPayThb: z.coerce.number().min(0),
});

export const invoiceEntityTypeSchema = z.enum(
  [
    "CUSTOMER_BOOKING",
    "BOOKING_CONTRACT",
    "SERVICE_OFFER",
    "SERVICE_CONTRACT",
    "RENTAL_CONTRACT",
    "MAINTENANCE_TICKET",
    "SMALL_SERVICE",
  ],
  { message: "Select a contract for this invoice" },
);

export const invoiceFormBaseSchema = z.object({
  entityType: invoiceEntityTypeSchema.optional(),
  entityId: z.preprocess(
    (val) => {
      if (val === "" || val == null || val === 0) return undefined;
      return val;
    },
    z.coerce
      .number()
      .int()
      .positive({ message: "Select a contract for this invoice" })
      .optional(),
  ),
  seller: invoiceSellerSchema,
  customer: invoiceCustomerSchema,
  document: invoiceDocumentSchema,
  items: z.array(invoiceLineItemSchema).min(1, "Add at least one line item"),
  discount: z.coerce.number().min(0),
  discountKind: z.enum(["fixed", "percent"]),
  discountPercentage: z.coerce.number().min(0).max(100),
  /** When `no`, discount inputs are hidden and the discount line is omitted from documents. */
  discountEnabled: z.enum(["yes", "no"]),
  vatEnabled: z.enum(["yes", "no"]),
  vatPercent: z.coerce.number().min(0).max(100),
  subtotal: z.coerce.number().min(0),
  beforeVat: z.coerce.number().min(0),
  vatAmount: z.coerce.number().min(0),
  grandTotal: z.coerce.number().min(0),
  maintenanceBreakdown: invoiceMaintenanceBreakdownSchema.optional(),
  remarks: invoiceRemarksSchema,
  signatures: invoiceSignaturesSchema,
  templateRevision: z
    .string()
    .optional()
    .transform((v) => resolveInvoiceTemplateRevision(v)),
});

export const invoiceFormSchema = invoiceFormBaseSchema.superRefine((data, ctx) => {
  const hasEntityType = data.entityType != null;
  const hasEntityId =
    data.entityId != null && Number.isFinite(data.entityId) && data.entityId > 0;
  if (!hasEntityType || !hasEntityId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["entityId"],
      message: "Select a contract for this invoice",
    });
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["entityType"],
      message: "Select a contract for this invoice",
    });
  }
  const due = data.document.dueDate?.trim() ?? "";
  if (!dmy.safeParse(due).success) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["document", "dueDate"],
      message: "Due date is required",
    });
  }
});

export type InvoiceFormValues = z.infer<typeof invoiceFormSchema>;
