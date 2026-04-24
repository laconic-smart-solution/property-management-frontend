import { z } from "zod";

export const svoServiceOfferFormSchema = z.object({
  serviceName: z.string().min(1, "Service name is required"),
  serviceCode: z.string().min(1, "Service code is required"),
  standardPriceThb: z.number().min(0, "Enter a non-negative amount"),
  billingCycle: z.enum(["ONE_TIME", "MONTHLY", "ANNUAL"]),
  paymentStructure: z.enum(["FULL", "SPLIT_70_30", "SPLIT_50_50", "CUSTOM"]),
  customSplitNotes: z.string(),
  unitOfMeasurement: z.string().min(1, "Unit of measurement is required"),
  description: z.string().min(1, "Description is required"),
  minimumContractPeriod: z.string(),
  internalNotes: z.string(),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export type SvoServiceOfferFormValues = z.infer<typeof svoServiceOfferFormSchema>;
