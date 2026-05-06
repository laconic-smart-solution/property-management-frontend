import { Button, Dialog, DialogContent, DialogHeader, DialogTitle, Input, showToast } from "@repo/ui";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { useState } from "react";
import type { ContractApis } from "../api/create-contract-apis";
import {
  useCreateMaintenanceRequestFeeTypeMutation,
  useDeleteMaintenanceRequestFeeTypeMutation,
  useMaintenanceRequestFeeTypesQuery,
  useUpdateMaintenanceRequestFeeTypeMutation,
} from "../hooks/use-service-contract-queries";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  apis: ContractApis;
};

export function MaintenanceRequestFeeTypesManageDialog({
  open,
  onOpenChange,
  apis,
}: Props) {
  const feeTypesQ = useMaintenanceRequestFeeTypesQuery(apis, { enabled: open });
  const createMut = useCreateMaintenanceRequestFeeTypeMutation(apis);
  const deleteMut = useDeleteMaintenanceRequestFeeTypeMutation(apis);
  const updateMut = useUpdateMaintenanceRequestFeeTypeMutation(apis);
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");

  const onCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      await createMut.mutateAsync({ name: trimmed });
      setName("");
      showToast.success({ title: "Maintenance request type added" });
    } catch (e) {
      showToast.error({
        title: "Could not add type",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    }
  };

  const onDelete = async (id: number) => {
    try {
      await deleteMut.mutateAsync(id);
      showToast.success({ title: "Maintenance request type deleted" });
    } catch (e) {
      showToast.error({
        title: "Could not delete type",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    }
  };

  const onStartEdit = (id: number, currentName: string) => {
    setEditingId(id);
    setEditingName(currentName);
  };

  const onCancelEdit = () => {
    setEditingId(null);
    setEditingName("");
  };

  const onSaveEdit = async () => {
    if (editingId == null) return;
    const trimmed = editingName.trim();
    if (!trimmed) return;
    try {
      await updateMut.mutateAsync({ id: editingId, body: { name: trimmed } });
      showToast.success({ title: "Maintenance request type updated" });
      onCancelEdit();
    } catch (e) {
      showToast.error({
        title: "Could not update type",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Manage maintenance request types</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex gap-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="New maintenance request type"
            />
            <Button type="button" onClick={() => void onCreate()} disabled={createMut.isPending}>
              Add
            </Button>
          </div>
          <div className="max-h-72 overflow-auto rounded-md border border-border">
            {(feeTypesQ.data ?? []).map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between border-b border-border px-3 py-2 last:border-b-0"
              >
                {editingId === row.id ? (
                  <>
                    <Input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="h-8"
                      placeholder="Type name"
                    />
                    <div className="ml-2 flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => void onSaveEdit()}
                        disabled={updateMut.isPending}
                        aria-label={`Save ${row.name}`}
                      >
                        <Check className="size-4 text-emerald-600" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={onCancelEdit}
                        aria-label="Cancel edit"
                      >
                        <X className="size-4" />
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="text-sm">{row.name}</span>
                    <div className="ml-2 flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onStartEdit(row.id, row.name)}
                        aria-label={`Edit ${row.name}`}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => void onDelete(row.id)}
                        disabled={deleteMut.isPending}
                        aria-label={`Delete ${row.name}`}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))}
            {!feeTypesQ.isLoading && (feeTypesQ.data ?? []).length === 0 ? (
              <p className="px-3 py-4 text-sm text-muted-foreground">No maintenance request types.</p>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
