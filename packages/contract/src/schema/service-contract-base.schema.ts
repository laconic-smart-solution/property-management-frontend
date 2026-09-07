import { z } from "zod";
import { isServiceContractTermMonths } from "../lib/contract-term";

/** Property scope for service contracts (Lily `POST /prty/.../pageable` + contract `entityType`). */
export const SERVICE_CONTRACT_PROPERTY_ENTITY_TYPES = [
  "PROJECT",
  "BUILDING",
  "FLOOR",
  "UNIT",
] as const;

export type ServiceContractPropertyEntityType =
  (typeof SERVICE_CONTRACT_PROPERTY_ENTITY_TYPES)[number];

export const SERVICE_CONTRACT_ENTITY_TYPES = [
  ...SERVICE_CONTRACT_PROPERTY_ENTITY_TYPES,
  "CUSTOMER_BOOKING",
  "SERVICE_OFFER",
] as const;

export const SERVICE_CONTRACT_BILLING_CYCLES = [
  "MONTHLY",
  "QUARTERLY",
  "SEMI_ANNUALLY",
  "ANNUALLY",
  "CUSTOM",
] as const;

const paymentTermRowSchema = z.object({
  serviceOfferId: z.preprocess(
    (val) => (val === "" || val == null || val === 0 ? undefined : val),
    z.coerce.number().int().positive().optional(),
  ),
  deliverables: z.string().max(2000),
  paymentPercent: z.coerce.number().min(0).max(100),
});

export type ServiceContractPaymentTermFormRow = z.infer<typeof paymentTermRowSchema>;

const serviceContractCoreSchema = z.object({
    customerUserId: z.coerce
      .number()
      .int()
      .refine((n) => n > 0, { message: "Select a customer user" }),
    serviceIds: z
      .array(z.coerce.number().int().positive())
      .min(1, "Select at least one service"),
    entityType: z.preprocess(
      (val) => (val === "" || val == null ? undefined : val),
      z.enum(SERVICE_CONTRACT_ENTITY_TYPES).optional(),
    ),
    entityId: z.preprocess(
      (val) =>
        val === "" || val == null || val === 0 ? undefined : val,
      z.coerce.number().int().positive().optional(),
    ),
    contractStartDate: z.string().min(1, "Start date is required"),
    contractTermMonths: z.coerce
      .number()
      .int()
      .refine(isServiceContractTermMonths, {
        message: "Select contract term",
      }),
    contractEndDate: z.string().min(1, "End date is required"),
    invoiceDueDayOfMonth: z.preprocess(
      (val) => (val === "" || val == null ? undefined : val),
      z.coerce.number().int().min(1).max(31).optional(),
    ),
    billingDayOfMonth: z.preprocess(
      (val) => (val === "" || val == null ? undefined : val),
      z.coerce.number().int().min(1).max(31).optional(),
    ),
    renew: z.boolean(),
    billingCycle: z.enum(SERVICE_CONTRACT_BILLING_CYCLES),
    cancellationNoticePeriod: z.coerce.number().int().min(0),
    additionalFormId: z.coerce.number().int().positive().nullable().optional(),
    maintenanceRequestFees: z
      .array(
        z.object({
          feeTypeId: z.coerce
            .number()
            .int()
            .positive("Select maintenance request type"),
          customerFeePercentage: z.coerce
            .number()
            .min(0, "Customer fee must be between 0 and 100")
            .max(100, "Customer fee must be between 0 and 100"),
          ownerFeePercentage: z.coerce
            .number()
            .min(0, "Owner fee must be between 0 and 100")
            .max(100, "Owner fee must be between 0 and 100"),
        }),
      )
      .default([]),
    paymentTerms: z.array(paymentTermRowSchema).default([]),
    agreedPaymentAmountThb: z.preprocess(
      (val) => (val === "" || val == null ? undefined : val),
      z.number().min(0, "Must be zero or greater").optional(),
    ),
    securityDepositThb: z.preprocess(
      (val) => (val === "" || val == null ? undefined : val),
      z.number().min(0, "Must be zero or greater").optional(),
    ),
});

/**
 * Base service-contract fields (`POST/PUT /service-contracts`).
 * `.passthrough()` keeps dynamic `frm` answers on the same RHF object for submit.
 */
export const serviceContractBaseSchema = serviceContractCoreSchema
  .passthrough()
  .superRefine((data, ctx) => {
    const hasType = data.entityType != null;
    const hasId = data.entityId != null && data.entityId > 0;
    if (hasType && !hasId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select a property entity",
        path: ["entityId"],
      });
    }
    if (!hasType && hasId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select entity type first",
        path: ["entityType"],
      });
    }

    const seenFeeTypes = new Set<number>();
    (data.maintenanceRequestFees ?? []).forEach((row, index) => {
      const feeTypeId = Number(row.feeTypeId);
      if (Number.isFinite(feeTypeId)) {
        if (seenFeeTypes.has(feeTypeId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Maintenance request type must be unique per contract",
            path: ["maintenanceRequestFees", index, "feeTypeId"],
          });
        } else {
          seenFeeTypes.add(feeTypeId);
        }
      }

      const total = Number(row.customerFeePercentage) + Number(row.ownerFeePercentage);
      if (!Number.isFinite(total) || Math.abs(total - 100) > 0.0001) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Customer fee + Owner fee must equal 100",
          path: ["maintenanceRequestFees", index, "ownerFeePercentage"],
        });
      }
    });

    if (data.billingCycle !== "CUSTOM") {
      const d = data.invoiceDueDayOfMonth;
      if (d == null || !Number.isFinite(d) || d < 1 || d > 31) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter payment due day (1–31 of the month).",
          path: ["invoiceDueDayOfMonth"],
        });
      }
      const billingDay = data.billingDayOfMonth;
      if (billingDay == null || !Number.isFinite(billingDay) || billingDay < 1 || billingDay > 31) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter billing day (1–31 of the month).",
          path: ["billingDayOfMonth"],
        });
      }
    }

    if (data.billingCycle === "CUSTOM") {
      const terms = data.paymentTerms ?? [];
      if (terms.length < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Add at least one payment milestone when billing cycle is Custom.",
          path: ["paymentTerms"],
        });
        return;
      }
      const sums = new Map<string, number>();
      terms.forEach((row, index) => {
        if (!row.deliverables?.trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Describe deliverables for this milestone",
            path: ["paymentTerms", index, "deliverables"],
          });
        }
        const key =
          row.serviceOfferId != null && row.serviceOfferId > 0
            ? String(row.serviceOfferId)
            : "_ungrouped";
        sums.set(key, (sums.get(key) ?? 0) + Number(row.paymentPercent));
      });
      for (const [key, sum] of sums) {
        if (Math.abs(sum - 100) > 0.01) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message:
              key === "_ungrouped"
                ? `Payment amount percentages must sum to 100% (currently ${sum.toFixed(2)}%).`
                : `Payment amounts for this service must sum to 100% (currently ${sum.toFixed(2)}%).`,
            path: ["paymentTerms"],
          });
        }
      }
    }
  });

/** Known contract fields; dynamic `frm` answers use bracket access + passthrough validation on submit. */
export type ServiceContractBaseFormValues = z.infer<typeof serviceContractCoreSchema>;
