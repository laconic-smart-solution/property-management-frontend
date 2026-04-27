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
    serviceId: z.coerce.number().int().positive(),
    entityType: z.enum(SERVICE_CONTRACT_ENTITY_TYPES),
    entityId: z.coerce.number().int().positive(),
    contractStartDate: z.string().min(1, "Start date is required"),
    contractEndDate: z.string().min(1, "End date is required"),
    renew: z.boolean(),
    billingCycle: z.enum(SERVICE_CONTRACT_BILLING_CYCLES),
    cancellationNoticePeriod: z.coerce.number().int().min(0),
    additionalFormId: z.coerce.number().int().positive().nullable().optional(),
  })
  .passthrough();

export type ServiceContractBaseFormValues = z.infer<typeof serviceContractBaseSchema>;
