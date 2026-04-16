import { z } from "zod";

export const cityCreateFormSchema = z.object({
  countryId: z.number().min(1, "Country is required"),
  name: z.string().trim().min(1, "Name is required"),
});

export type CityCreateFormValues = z.infer<typeof cityCreateFormSchema>;

export const cityEditFormSchema = cityCreateFormSchema;
export type CityEditFormValues = z.infer<typeof cityEditFormSchema>;
