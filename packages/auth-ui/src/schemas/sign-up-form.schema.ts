import { z } from "zod";

/** Shared field definitions with {@link SignUpPage}; extend for admin “create user” flows. */
export const signUpFieldsSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required."),
  lastName: z.string().trim().min(1, "Last name is required."),
  loginName: z.string().trim().min(3, "Username must be at least 3 characters."),
  loginEmail: z.string().trim().email("Please enter a valid email."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  confirmPassword: z.string().min(8, "Confirm your password."),
  phoneNumber: z.string().trim().optional(),
});

export const signUpFormSchema = signUpFieldsSchema
  .extend({
    acceptTerms: z.boolean().refine((value) => value === true, {
      message: "Please accept the terms and conditions.",
    }),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type SignUpFormValues = z.infer<typeof signUpFormSchema>;
