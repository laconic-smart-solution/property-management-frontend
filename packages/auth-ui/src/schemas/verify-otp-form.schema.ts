import { z } from "zod";

export const verifyOtpFormSchema = z.object({
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be 6 digits."),
});

export type VerifyOtpFormValues = z.infer<typeof verifyOtpFormSchema>;
