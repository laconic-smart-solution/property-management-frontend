import { z } from "zod";

export const projectFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  cityId: z
    .number()
    .refine((n) => Number.isFinite(n) && n > 0, "City is required"),
  timezone: z.string().min(1, "Timezone is required"),
  status: z.enum(["ACTIVE", "MAINTENANCE", "CLOSED"]),
});

export type ProjectFormValues = z.infer<typeof projectFormSchema>;
