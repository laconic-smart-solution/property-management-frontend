import { z } from "zod";

export const unitTypeCreateFormSchema = z.object({
  type: z.string().trim().min(1, "Name is required"),
  color: z.string().trim().min(1, "Color is required"),
});

export type UnitTypeCreateFormValues = z.infer<typeof unitTypeCreateFormSchema>;
