import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormSelect, FormTextInput } from "@repo/ui";
import { useForm, useWatch } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { AppDialog, DialogActions } from "@tenant-management/components/AppDialog";
import {
  createOrgUserFormSchema,
  findCustomerRoleId,
  resolveCreateUserNames,
  type CreateOrgUserFormValues,
} from "@tenant-management/features/users/create-org-user-form.schema";
import { useCreateLilyUser } from "@tenant-management/shared/queries/lily-user.query";
import { tnntKeys } from "@tenant-management/shared/queries/tnnt.query-keys";
import { lilyRoleService } from "@tenant-management/shared/services/lily-role.service";
import { lilyUserProfileService } from "@tenant-management/shared/services/lily-user-profile.service";

const FORM_ID = "create-org-user-form";

const CUSTOMER_TYPE_OPTIONS = [
  { value: "INDIVIDUAL", label: "Individual" },
  { value: "CORPORATE", label: "Company" },
] as const;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CreateUserDialog({ open, onOpenChange }: Props) {
  const createUser = useCreateLilyUser();

  const rolesQuery = useQuery({
    queryKey: tnntKeys.lilyRoles.list(),
    queryFn: () => lilyRoleService.listPage(),
    enabled: open,
  });

  const roleOptions = useMemo(() => {
    const rows = rolesQuery.data ?? [];
    return rows
      .filter((r) => r.id != null && r.id > 0)
      .map((r) => ({
        value: String(r.id),
        label: r.name?.trim() || `Role #${r.id}`,
      }));
  }, [rolesQuery.data]);

  const form = useForm<CreateOrgUserFormValues>({
    resolver: zodResolver(createOrgUserFormSchema),
    defaultValues: {
      customerType: "INDIVIDUAL",
      companyName: "",
      firstName: "",
      lastName: "",
      loginName: "",
      loginEmail: "",
      password: "",
      confirmPassword: "",
      phoneNumber: "",
      tenantTaxId: "",
      address: "",
      roleId: undefined,
    },
  });

  const customerTypeWatch = useWatch({ control: form.control, name: "customerType" });
  const isCompany = customerTypeWatch === "CORPORATE";

  const customerRoleId = useMemo(
    () => findCustomerRoleId(rolesQuery.data ?? []),
    [rolesQuery.data],
  );

  useEffect(() => {
    if (!open || !isCompany || customerRoleId == null) {
      return;
    }
    form.setValue("roleId", customerRoleId, { shouldValidate: true, shouldDirty: true });
  }, [open, isCompany, customerRoleId, form]);

  function resetAndClose() {
    form.reset();
    onOpenChange(false);
  }

  async function onSubmit(values: CreateOrgUserFormValues) {
    const roleId = values.roleId;
    if (roleId == null || roleId <= 0) return;

    try {
      const { firstName, lastName } = resolveCreateUserNames(values);
      const resUser = await createUser.mutateAsync({
        roleId,
        email: values.loginEmail.trim(),
        username: values.loginName.trim(),
        password: values.password,
        firstName,
        lastName,
        phoneNumber: values.phoneNumber?.trim() || undefined,
        address: values.address?.trim() || undefined,
        tenantTaxId: values.tenantTaxId?.trim() || undefined,
        tenantCompanyName: isCompany ? values.companyName?.trim() : undefined,
      });

      if (resUser?.id) {
        const profilePayload: {
          phoneNumber?: string;
          address?: string;
          tenantTaxId?: string;
          tenantCompanyName?: string;
          tenantCompanyContactPhNo?: string;
        } = {};
        if (values.phoneNumber?.trim()) profilePayload.phoneNumber = values.phoneNumber.trim();
        if (values.address?.trim()) profilePayload.address = values.address.trim();
        if (values.tenantTaxId?.trim()) profilePayload.tenantTaxId = values.tenantTaxId.trim();
        if (isCompany && values.companyName?.trim()) {
          profilePayload.tenantCompanyName = values.companyName.trim();
          if (values.phoneNumber?.trim()) {
            profilePayload.tenantCompanyContactPhNo = values.phoneNumber.trim();
          }
        }
        if (Object.keys(profilePayload).length > 0) {
          await lilyUserProfileService.updateByUserId(resUser.id, profilePayload).catch(() => null);
        }
      }
      resetAndClose();
    } catch {
      // Error toast from useCreateLilyUser
    }
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          form.reset();
        }
        onOpenChange(next);
      }}
      title="Create user"
      description='Matches the public "Create account" sign-up fields, plus an organization role. Creates the user in Lily for the current organization (no OTP step).'
      footer={
        <DialogActions
          onCancel={() => resetAndClose()}
          submitFormId={FORM_ID}
          saveLabel={createUser.isPending ? "Creating…" : "Create user"}
          saving={createUser.isPending}
        />
      }
    >
      <Form {...form}>
        <form
          id={FORM_ID}
          className="space-y-4"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormSelect
            form={form}
            name="customerType"
            label="Customer type"
            required
            options={[...CUSTOMER_TYPE_OPTIONS]}
          />

          {isCompany ? (
            <FormTextInput
              form={form}
              name="companyName"
              label="Company name"
              required
              placeholder="Acme Co., Ltd."
            />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <FormTextInput
                form={form}
                name="firstName"
                label="First name"
                required
              />
              <FormTextInput
                form={form}
                name="lastName"
                label="Last name"
                required
              />
            </div>
          )}

          <FormSelect
            form={form}
            name="roleId"
            label="Role"
            placeholder={isCompany ? "Customer" : "Select role…"}
            required
            valueType="number"
            options={roleOptions}
            disabled={
              rolesQuery.isPending ||
              rolesQuery.isError ||
              (isCompany && customerRoleId != null)
            }
          />
          {isCompany && customerRoleId == null && !rolesQuery.isPending ? (
            <p className="text-sm text-amber-700">
              No &quot;Customer&quot; role found for this organization. Create one or choose
              Individual.
            </p>
          ) : null}

          <FormTextInput
            form={form}
            name="loginName"
            label="Username"
            required
          />
          <FormTextInput
            form={form}
            name="loginEmail"
            label="Email"
            type="email"
            required
          />
          <FormTextInput
            form={form}
            name="password"
            label="Password"
            type="password"
            required
          />
          <FormTextInput
            form={form}
            name="confirmPassword"
            label="Confirm password"
            type="password"
            required
          />
          <FormTextInput
            form={form}
            name="phoneNumber"
            label="Phone number (optional)"
            type="tel"
            placeholder="+66 81 234 5678"
          />
          <FormTextInput
            form={form}
            name="tenantTaxId"
            label="Tenant tax ID (optional)"
            placeholder="0105567015789"
          />
          <FormTextInput
            form={form}
            name="address"
            label="Address (optional)"
            placeholder="123 Main St, Bangkok"
          />

          {rolesQuery.isError ? (
            <p className="text-sm text-red-600">
              Could not load roles. Check your permissions and try again.
            </p>
          ) : null}
        </form>
      </Form>
    </AppDialog>
  );
}
