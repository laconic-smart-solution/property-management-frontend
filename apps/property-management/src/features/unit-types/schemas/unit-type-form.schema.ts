import { z } from "zod";

const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{6})$/;

export const unitTypeCreateFormSchema = z.object({
  type: z.string().trim().min(1, "Name is required"),
  color: z
    .string()
    .trim()
    .min(1, "Color is required")
    .regex(HEX_COLOR_REGEX, "Color must be a valid hex value, e.g. #6366F1"),
});

export type UnitTypeCreateFormValues = z.infer<typeof unitTypeCreateFormSchema>;

export const unitTypeEditFormSchema = unitTypeCreateFormSchema;
export type UnitTypeEditFormValues = z.infer<typeof unitTypeEditFormSchema>;
