import { z } from "zod";

function isValidEmail(value: string): boolean {
  return z.string().email().safeParse(value).success;
}

function isValidUsername(value: string): boolean {
  return /^[a-zA-Z0-9._-]{3,64}$/.test(value);
}

export const loginFormSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Email or username is required.")
    .superRefine((val, ctx) => {
      if (isValidEmail(val) || isValidUsername(val)) return;
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid email or username (3+ characters for username).",
      });
    }),
  password: z.string().min(1, "Password is required."),
  acceptTerms: z.boolean().refine((value) => value === true, {
    message: "Please accept the terms and conditions.",
  }),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
