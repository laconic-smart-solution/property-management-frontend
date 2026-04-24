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
import { useMockRoles } from "@role-and-permission/features/roles/MockRolesContext";
import { rbacPath } from "@role-and-permission/lib/routes.paths";

export function CreateRoleDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { addRole } = useMockRoles();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setName("");
    setDescription("");
  };

  const onSubmit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      showToast.warning({ title: "Name is required" });
      return;
    }
    setSaving(true);
    const role = addRole({ name: trimmed, description: description.trim() });
    setSaving(false);
    onOpenChange(false);
    reset();
    showToast.success({ title: "Role created (mock)" });
    navigate(rbacPath.roleDetail(role.id));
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
            Define a role that will be assigned to users. Permissions are
            selected per module; API wiring is not available yet.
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
          <div className="space-y-1.5">
            <Label htmlFor="rp-role-desc">Description (optional)</Label>
            <Input
              id="rp-role-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What this role is for"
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
          <Button type="button" onClick={onSubmit} disabled={saving}>
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
