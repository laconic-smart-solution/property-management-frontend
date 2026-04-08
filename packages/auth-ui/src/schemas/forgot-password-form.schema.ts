import { z } from "zod";

export const forgotPasswordFormSchema = z.object({
  email: z.string().trim().email("Please enter a valid email."),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;
