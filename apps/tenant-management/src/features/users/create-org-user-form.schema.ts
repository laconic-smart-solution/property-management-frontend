import { signUpFieldsSchema } from "@repo/auth-ui";
import { z } from "zod";

/**
 * Same fields as {@link SignUpPage} (`signUpFieldsSchema`), plus org `roleId`
 * required by `POST /api/v1/users` (`LilyUserCreateRequest`).
 */
export const createOrgUserFormSchema = signUpFieldsSchema
  .extend({
    roleId: z.number().int().optional(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  })
  .refine((v) => v.roleId != null && v.roleId > 0, {
    path: ["roleId"],
    message: "Select a role.",
  });

export type CreateOrgUserFormValues = z.infer<typeof createOrgUserFormSchema>;
