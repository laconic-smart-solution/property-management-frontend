import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  showToast,
} from "@repo/ui";
import { rbacPath } from "@role-and-permission/lib/routes.paths";
import { createRole } from "@role-and-permission/shared/api/lily-rbac-api";

export function CreateRoleDialog({
  open,
  onOpenChange,
  organizationId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: number | null;
  onCreated?: () => void;
}) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [systemRole, setSystemRole] = useState(false);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setName("");
    setSystemRole(false);
  };

  const onSubmit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      showToast.warning({ title: "Name is required" });
      return;
    }
    if (organizationId == null) {
      showToast.warning({
        title: "Organization required",
        description: "Select an organization in the shell header first.",
      });
      return;
    }
    setSaving(true);
    try {
      const row = await createRole({
        organizationId,
        name: trimmed,
        systemRole,
        permissionIds: [],
      });
      onCreated?.();
      onOpenChange(false);
      reset();
      showToast.success({ title: "Role created" });
      navigate(rbacPath.roleDetail(String(row.id)));
    } catch (e) {
      showToast.error({
        title: "Create failed",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create role</DialogTitle>
          <DialogDescription>
            Creates a role in Lily for the selected organization. Assign
            permissions on the next screen.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="rp-role-name">Name</Label>
            <Input
              id="rp-role-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Leasing manager"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-stone-800">
            <input
              type="checkbox"
              className="size-4 rounded border-stone-300"
              checked={systemRole}
              onChange={(e) => setSystemRole(e.target.checked)}
            />
            System role
          </label>
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" onClick={() => void onSubmit()} disabled={saving}>
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
