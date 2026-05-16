import { z } from "zod";

const paymentTermRowSchema = z.object({
  deliverables: z.string().min(1, "Describe deliverables for this milestone").max(2000),
  paymentPercent: z.number().min(0, "Min 0").max(100, "Max 100"),
});

export const svoServiceOfferFormSchema = z
  .object({
    serviceName: z.string().min(1, "Service name is required"),
    serviceCode: z.string().min(1, "Service code is required"),
    standardPriceThb: z.number().min(0, "Enter a non-negative amount"),
    billingCycle: z.enum([
      "ONE_TIME",
      "MONTHLY",
      "QUARTERLY",
      "SEMI_ANNUALLY",
      "ANNUAL",
      "CUSTOM",
    ]),
    paymentStructure: z.enum(["FULL", "SPLIT_70_30", "SPLIT_50_50", "CUSTOM"]),
    customSplitNotes: z.string(),
    unitOfMeasurement: z
      .string()
      .min(1, "Unit label is required")
      .max(500, "At most 500 characters"),
    description: z.string().min(1, "Description is required"),
    minimumContractPeriod: z.string(),
    internalNotes: z.string(),
    status: z.enum(["ACTIVE", "INACTIVE"]),
    defaultPaymentTerms: z.array(paymentTermRowSchema),
  })
  .superRefine((data, ctx) => {
    if (data.billingCycle !== "CUSTOM") return;
    if (data.defaultPaymentTerms.length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Add at least one payment milestone when billing cycle is Custom.",
        path: ["defaultPaymentTerms"],
      });
      return;
    }
    const sum = data.defaultPaymentTerms.reduce((s, r) => s + r.paymentPercent, 0);
    if (Math.abs(sum - 100) > 0.01) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Payment amount percentages must sum to 100% (currently ${sum.toFixed(2)}%).`,
        path: ["defaultPaymentTerms"],
      });
    }
  });

export type SvoServiceOfferFormValues = z.infer<typeof svoServiceOfferFormSchema>;
