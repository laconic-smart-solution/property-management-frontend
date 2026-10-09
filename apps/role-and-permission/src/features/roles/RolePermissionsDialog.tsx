import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";
import { RolePermissionsEditor } from "@role-and-permission/features/roles/RolePermissionsEditor";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roleId: number;
  roleName: string;
};

/** Fixed-size permissions dialog — mounts editor only while open. */
export function RolePermissionsDialog({
  open,
  onOpenChange,
  roleId,
  roleName,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(85vh,820px)] w-[min(960px,96vw)] max-w-[min(960px,96vw)] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4 text-left">
          <DialogTitle>Module & permissions</DialogTitle>
          <DialogDescription>
            {roleName} — pick a module, toggle permissions, then save.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-hidden px-4 py-3 sm:px-5">
          {open ? (
            <RolePermissionsEditor roleId={roleId} compact />
          ) : null}
        </div>

        <DialogFooter className="shrink-0 border-t border-border px-6 py-3 sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
