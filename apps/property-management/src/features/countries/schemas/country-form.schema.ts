import { z } from "zod";

export const countryCreateFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
});

export type CountryCreateFormValues = z.infer<typeof countryCreateFormSchema>;

export const countryEditFormSchema = countryCreateFormSchema;

export type CountryEditFormValues = z.infer<typeof countryEditFormSchema>;
