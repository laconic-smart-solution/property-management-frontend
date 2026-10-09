import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormSelect, type FormSelectOption } from "@repo/ui";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  AppDialog,
  DialogActions,
} from "@tenant-management/components/AppDialog";
import { useUpdateUserRole } from "@tenant-management/shared/queries/tnnt-customer.query";
import { tnntKeys } from "@tenant-management/shared/queries/tnnt.query-keys";
import { lilyRoleService } from "@tenant-management/shared/services/lily-role.service";
import type { TnntCustomerDto } from "@tenant-management/shared/types/tnnt-api.types";

const CHANGE_ROLE_FORM_ID = "change-user-role-form";

const changeRoleSchema = z.object({
  roleId: z.number().int().positive("Select a role."),
});

type ChangeRoleFormValues = z.infer<typeof changeRoleSchema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: TnntCustomerDto | null;
};

export function ChangeUserRoleDialog({ open, onOpenChange, customer }: Props) {
  const updateRole = useUpdateUserRole();

  const rolesQuery = useQuery({
    queryKey: tnntKeys.lilyRoles.list(),
    queryFn: () => lilyRoleService.listPage(),
    enabled: open,
  });

  const roleOptions = useMemo((): FormSelectOption[] => {
    return (rolesQuery.data ?? [])
      .filter((r) => r.id != null && r.id > 0)
      .map((r) => ({
        value: String(r.id),
        label: r.name?.trim() || `Role #${r.id}`,
      }));
  }, [rolesQuery.data]);

  const form = useForm<ChangeRoleFormValues>({
    resolver: zodResolver(changeRoleSchema),
    defaultValues: { roleId: 0 },
  });

  useEffect(() => {
    if (!open || !customer) return;
    form.reset({
      roleId: customer.roleId != null && customer.roleId > 0 ? customer.roleId : undefined,
    });
  }, [open, customer, form]);

  async function onSubmit(values: ChangeRoleFormValues) {
    const userId = customer?.userId ?? customer?.id;
    if (userId == null || userId <= 0) return;
    await updateRole.mutateAsync({ userId, roleId: values.roleId });
    onOpenChange(false);
  }

  const displayName =
    customer?.companyName?.trim() ||
    customer?.username?.trim() ||
    customer?.userEmail?.trim() ||
    (customer?.id != null ? `User #${customer.id}` : "User");

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Change role"
      description={`Update the organization role for ${displayName}.`}
      footer={
        <DialogActions
          onCancel={() => onOpenChange(false)}
          saveLabel="Save role"
          saving={updateRole.isPending}
          submitFormId={CHANGE_ROLE_FORM_ID}
        />
      }
    >
      <Form {...form}>
        <form
          id={CHANGE_ROLE_FORM_ID}
          className="space-y-4"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormSelect
            form={form}
            name="roleId"
            label="Role"
            required
            valueType="number"
            placeholder="Select role…"
            options={roleOptions}
            disabled={rolesQuery.isPending || rolesQuery.isError || updateRole.isPending}
          />
          {rolesQuery.isError ? (
            <p className="text-sm text-destructive">Could not load roles. Check your permissions.</p>
          ) : null}
        </form>
      </Form>
    </AppDialog>
  );
}
