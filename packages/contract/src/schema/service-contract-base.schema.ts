import { z } from "zod";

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

/**
 * Base service-contract fields (`POST/PUT /service-contracts`).
 * `.passthrough()` keeps dynamic `frm` answers on the same RHF object for submit.
 */
export const serviceContractBaseSchema = z
  .object({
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
    contractEndDate: z.string().min(1, "End date is required"),
    invoiceDueDate: z.string().min(1, "Payment due date is required"),
    renew: z.boolean(),
    billingCycle: z.enum(SERVICE_CONTRACT_BILLING_CYCLES),
    cancellationNoticePeriod: z.coerce.number().int().min(0),
    additionalFormId: z.coerce.number().int().positive().nullable().optional(),
  })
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
  });

export type ServiceContractBaseFormValues = z.infer<typeof serviceContractBaseSchema>;
