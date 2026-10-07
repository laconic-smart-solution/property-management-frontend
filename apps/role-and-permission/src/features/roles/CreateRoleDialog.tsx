import { useState } from "react";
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
  /** Called with the new role so the list can open permissions in-place. */
  onCreated?: (role: { id: number; name: string }) => void;
}) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setName("");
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
        systemRole: false,
        permissionIds: [],
      });
      onOpenChange(false);
      reset();
      showToast.success({ title: "Role created" });
      onCreated?.({ id: row.id, name: row.name?.trim() || trimmed });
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
            permissions next without leaving this page.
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
