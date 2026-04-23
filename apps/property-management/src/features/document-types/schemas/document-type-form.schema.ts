import { z } from "zod";

const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{6})$/;

export const documentTypeCreateFormSchema = z.object({
  type: z.string().trim().min(1, "Name is required"),
  color: z
    .string()
    .trim()
    .min(1, "Color is required")
    .regex(HEX_COLOR_REGEX, "Color must be a valid hex value, e.g. #6366F1"),
});

export type DocumentTypeCreateFormValues = z.infer<
  typeof documentTypeCreateFormSchema
>;

export const documentTypeEditFormSchema = documentTypeCreateFormSchema;
export type DocumentTypeEditFormValues = z.infer<
  typeof documentTypeEditFormSchema
>;
