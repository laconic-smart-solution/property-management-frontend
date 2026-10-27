import { signUpFieldsSchema } from "@repo/auth-ui";
import { z } from "zod";

export const CREATE_USER_CUSTOMER_TYPES = ["INDIVIDUAL", "CORPORATE"] as const;

export type CreateUserCustomerType = (typeof CREATE_USER_CUSTOMER_TYPES)[number];

/**
 * Same fields as {@link SignUpPage} (`signUpFieldsSchema`), plus org `roleId`
 * required by `POST /api/v1/users` (`LilyUserCreateRequest`).
 */
export const createOrgUserFormSchema = signUpFieldsSchema
  .extend({
    customerType: z.enum(CREATE_USER_CUSTOMER_TYPES),
    companyName: z.string().trim().optional(),
    firstName: z.string().trim().optional(),
    lastName: z.string().trim().optional(),
    roleId: z.number().int().optional(),
    tenantTaxId: z
      .string()
      .trim()
      .refine(
        (val) => {
          const d = val.replace(/\D/g, "");
          return d.length === 0 || d.length === 13;
        },
        { message: "Tenant tax ID must be empty or 13 digits." },
      )
      .optional(),
    address: z.string().trim().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.customerType === "INDIVIDUAL") {
      if (!v.firstName?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "First name is required.",
          path: ["firstName"],
        });
      }
      if (!v.lastName?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Last name is required.",
          path: ["lastName"],
        });
      }
    } else if (!v.companyName?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Company name is required.",
        path: ["companyName"],
      });
    }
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

/** SSO sign-up requires first/last name; company accounts use last name `COMPANY`. */
export const COMPANY_USER_LAST_NAME = "COMPANY";

/** Matches org bootstrap role from {@code OrganizationServiceImpl.CUSTOMER_ROLE_NAME}. */
export const CUSTOMER_ROLE_NAME = "Customer";

export function findCustomerRoleId(
  roles: ReadonlyArray<{ id?: number; name?: string | null }>,
): number | undefined {
  const match = roles.find(
    (r) =>
      r.id != null &&
      r.id > 0 &&
      r.name?.trim().toLowerCase() === CUSTOMER_ROLE_NAME.toLowerCase(),
  );
  return match?.id;
}

export function resolveCreateUserNames(values: CreateOrgUserFormValues): {
  firstName: string;
  lastName: string;
} {
  if (values.customerType === "CORPORATE") {
    return {
      firstName: values.companyName!.trim(),
      lastName: COMPANY_USER_LAST_NAME,
    };
  }
  return {
    firstName: values.firstName!.trim(),
    lastName: values.lastName!.trim(),
  };
}
