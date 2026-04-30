import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormSelect } from "@repo/ui";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AppDialog, DialogActions } from "@tenant-management/components/AppDialog";
import { useAddLilyUserToOrganization } from "@tenant-management/shared/queries/lily-user.query";
import { lilyOrganizationService } from "@tenant-management/shared/services/lily-organization.service";
import { lilyRoleService } from "@tenant-management/shared/services/lily-role.service";
import { lilyUserService } from "@tenant-management/shared/services/lily-user.service";
import { tnntKeys } from "@tenant-management/shared/queries/tnnt.query-keys";

const FORM_ID = "add-user-to-organization-form";

const schema = z.object({
  organizationId: z.number().int().positive("Organization is required"),
  roleId: z.number().int().positive("Role is required"),
  userId: z.number().int().positive("User is required"),
});

type FormValues = z.infer<typeof schema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function AddUserToOrganizationDialog({ open, onOpenChange }: Props) {
  const addUserToOrganization = useAddLilyUserToOrganization();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      organizationId: undefined,
      roleId: undefined,
      userId: undefined,
    },
  });

  const selectedOrganizationId = form.watch("organizationId");

  const organizationsQuery = useQuery({
    queryKey: [...tnntKeys.lilyUsers.all(), "organizations"],
    queryFn: () => lilyOrganizationService.listAll(),
    enabled: open,
  });

  const usersQuery = useQuery({
    queryKey: [...tnntKeys.lilyUsers.all(), "all-users"],
    queryFn: () => lilyUserService.listAll(),
    enabled: open,
  });

  const rolesQuery = useQuery({
    queryKey: [...tnntKeys.lilyRoles.all(), "by-org", selectedOrganizationId ?? -1],
    queryFn: () => lilyRoleService.listPage(selectedOrganizationId),
    enabled: open && selectedOrganizationId != null && selectedOrganizationId > 0,
  });

  const organizationOptions = useMemo(
    () =>
      (organizationsQuery.data ?? [])
        .filter((r) => r.id != null && r.id > 0)
        .map((r) => ({
          value: String(r.id),
          label: r.name?.trim() || `Organization #${r.id}`,
        })),
    [organizationsQuery.data],
  );

  const roleOptions = useMemo(
    () =>
      (rolesQuery.data ?? [])
        .filter((r) => r.id != null && r.id > 0)
        .map((r) => ({
          value: String(r.id),
          label: r.name?.trim() || `Role #${r.id}`,
        })),
    [rolesQuery.data],
  );

  const userOptions = useMemo(
    () =>
      (usersQuery.data ?? [])
        .filter((u) => u.id != null && u.id > 0)
        .map((u) => {
          const label =
            [u.firstName?.trim(), u.lastName?.trim()].filter(Boolean).join(" ").trim() ||
            u.username?.trim() ||
            u.email?.trim() ||
            `User #${u.id}`;
          const suffix = u.email?.trim() ? ` (${u.email.trim()})` : "";
          return {
            value: String(u.id),
            label: `${label}${suffix}`,
          };
        }),
    [usersQuery.data],
  );

  function resetAndClose() {
    form.reset();
    onOpenChange(false);
  }

  async function onSubmit(values: FormValues) {
    try {
      await addUserToOrganization.mutateAsync({
        organizationId: values.organizationId,
        roleId: values.roleId,
        userId: values.userId,
      });
      resetAndClose();
    } catch {
      // toast handled in mutation
    }
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) form.reset();
        onOpenChange(next);
      }}
      title="Add user to organization"
      description="Assign an existing user to an organization with a selected role."
      footer={
        <DialogActions
          onCancel={() => resetAndClose()}
          submitFormId={FORM_ID}
          saveLabel={addUserToOrganization.isPending ? "Saving…" : "Save"}
          saving={addUserToOrganization.isPending}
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
            name="organizationId"
            label="Organization"
            required
            valueType="number"
            placeholder="Select organization…"
            options={organizationOptions}
            disabled={organizationsQuery.isPending || organizationsQuery.isError}
          />

          <FormSelect
            form={form}
            name="roleId"
            label="Role"
            required
            valueType="number"
            placeholder={
              selectedOrganizationId ? "Select role…" : "Select organization first"
            }
            options={roleOptions}
            disabled={
              selectedOrganizationId == null ||
              rolesQuery.isPending ||
              rolesQuery.isError
            }
          />

          <FormSelect
            form={form}
            name="userId"
            label="User"
            required
            valueType="number"
            placeholder="Select user…"
            options={userOptions}
            disabled={usersQuery.isPending || usersQuery.isError}
          />
        </form>
      </Form>
    </AppDialog>
  );
}
