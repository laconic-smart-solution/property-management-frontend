import { isServiceContractTermMonths } from "@repo/contract";
import { z } from "zod";

export const RENTAL_CONTRACT_PROPERTY_ENTITY_TYPES = [
  "PROJECT",
  "BUILDING",
  "FLOOR",
  "UNIT",
] as const;

export type RentalContractPropertyEntityType =
  (typeof RENTAL_CONTRACT_PROPERTY_ENTITY_TYPES)[number];

export const RENTAL_CONTRACT_BILLING_CYCLES = [
  "MONTHLY",
  "QUARTERLY",
  "SEMI_ANNUALLY",
  "ANNUALLY",
] as const;

const rentalContractCoreSchema = z.object({
  customerUserId: z.coerce
    .number()
    .int()
    .refine((n) => n > 0, { message: "Select a customer user" }),
  entityType: z.enum(RENTAL_CONTRACT_PROPERTY_ENTITY_TYPES, {
    message: "Select entity type",
  }),
  entityId: z.coerce
    .number()
    .int()
    .positive("Select a property entity"),
  contractStartDate: z.string().min(1, "Start date is required"),
  contractTermMonths: z.coerce
    .number()
    .int()
    .refine(isServiceContractTermMonths, {
      message: "Select contract term",
    }),
  contractEndDate: z.string().min(1, "End date is required"),
  invoiceDueDayOfMonth: z.coerce.number().int().min(1).max(31),
  billingCycle: z.enum(RENTAL_CONTRACT_BILLING_CYCLES),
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
  agreedPaymentAmountThb: z.coerce
    .number()
    .min(0.0001, "Agreed payment must be positive (THB)"),
  securityDepositThb: z.preprocess(
    (val) => (val === "" || val == null ? undefined : val),
    z.number().min(0, "Must be zero or greater").optional(),
  ),
});

/**
 * Base rental-contract fields (`POST/PUT /rental-contracts`).
 * `.passthrough()` keeps dynamic `frm` answers on the same RHF object for submit.
 */
export const rentalContractBaseSchema = rentalContractCoreSchema
  .passthrough()
  .superRefine((data, ctx) => {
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
  });

export type RentalContractBaseFormValues = z.infer<typeof rentalContractCoreSchema>;
