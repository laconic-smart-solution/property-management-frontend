import { z } from "zod";

export const customerFormSchema = z.object({
  companyName: z.string().trim().min(1, "Company / individual name is required"),
  customerType: z.enum(["INDIVIDUAL", "CORPORATE"]),
  nationality: z.string().optional(),
  phone: z.string().trim().min(1, "Phone is required"),
  address: z.string().optional(),
  taxId: z.string().optional(),
  preferredLanguage: z.enum(["EN", "TH"]),
  status: z.enum(["ACTIVE", "INACTIVE", "BLACKLISTED"]),
});

export type CustomerFormValues = z.infer<typeof customerFormSchema>;
