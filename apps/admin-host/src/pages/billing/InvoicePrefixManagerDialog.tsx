import { useCallback, useEffect, useState } from "react";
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
  Textarea,
  showToast,
} from "@repo/ui";
import {
  createInvcPrefix,
  deleteInvcPrefix,
  getInvcPrefixes,
  updateInvcPrefix,
  type InvcPrefix,
  type InvcPrefixInput,
} from "@/shared/api/lily-invc-prefix-api";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import { Edit2, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPrefixChanged?: () => void;
};

export function InvoicePrefixManagerDialog({ open, onOpenChange, onPrefixChanged }: Props) {
  const [prefixes, setPrefixes] = useState<InvcPrefix[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit / Add form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionDetail, setDescriptionDetail] = useState("");
  const [note, setNote] = useState("");

  const loadPrefixes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getInvcPrefixes();
      setPrefixes(data);
    } catch (e: unknown) {
      showToast.error({
        title: "Failed to load prefixes",
        description: axiosErrorMessage(e, "Unknown error"),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      void loadPrefixes();
    } else {
      setIsFormOpen(false);
      setEditingId(null);
    }
  }, [open, loadPrefixes]);

  function resetForm() {
    setName("");
    setDescription("");
    setDescriptionDetail("");
    setNote("");
    setEditingId(null);
    setIsFormOpen(false);
  }

  function handleStartAdd() {
    resetForm();
    setIsFormOpen(true);
  }

  function handleStartEdit(p: InvcPrefix) {
    setEditingId(p.id);
    setName(p.name);
    setDescription(p.description ?? "");
    setDescriptionDetail(p.descriptionDetail ?? "");
    setNote(p.note ?? "");
    setIsFormOpen(true);
  }

  async function handleSave() {
    if (!name.trim()) {
      showToast.error({
        title: "Validation error",
        description: "Prefix name is required.",
      });
      return;
    }

    setSaving(true);
    const payload: InvcPrefixInput = {
      name: name.trim(),
      description: description.trim() || null,
      descriptionDetail: descriptionDetail.trim() || null,
      note: note.trim() || null,
    };

    try {
      if (editingId) {
        await updateInvcPrefix(editingId, payload);
        showToast.success({
          title: "Prefix updated",
          description: `"${payload.name}" has been updated.`,
        });
      } else {
        await createInvcPrefix(payload);
        showToast.success({
          title: "Prefix created",
          description: `"${payload.name}" has been added.`,
        });
      }
      resetForm();
      await loadPrefixes();
      onPrefixChanged?.();
      window.dispatchEvent(new Event("invoice-prefixes-changed"));
    } catch (e: unknown) {
      showToast.error({
        title: "Could not save prefix",
        description: axiosErrorMessage(e, "Unknown error"),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(p: InvcPrefix) {
    if (!window.confirm(`Are you sure you want to delete prefix "${p.name}"?`)) return;
    try {
      await deleteInvcPrefix(p.id);
      showToast.success({
        title: "Prefix deleted",
        description: `"${p.name}" was removed.`,
      });
      await loadPrefixes();
      onPrefixChanged?.();
      window.dispatchEvent(new Event("invoice-prefixes-changed"));
    } catch (e: unknown) {
      showToast.error({
        title: "Could not delete prefix",
        description: axiosErrorMessage(e, "Unknown error"),
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-6 overflow-hidden">
        <DialogHeader className="shrink-0 pb-3 border-b">
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <Sparkles className="size-5 text-amber-500" />
            Invoice Detail Prefixes
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Configure reusable line detail prefixes for your organization. Users can pick these templates to customize invoice lines.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {/* Header Action */}
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">
              Organization Prefixes ({prefixes.length})
            </h3>
            {!isFormOpen && (
              <Button size="sm" onClick={handleStartAdd} className="gap-1.5 h-8 text-xs font-semibold">
                <Plus className="size-3.5" />
                Add prefix
              </Button>
            )}
          </div>

          {/* Add / Edit Form Panel */}
          {isFormOpen && (
            <div className="rounded-xl border border-border/80 bg-muted/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {editingId ? "Edit Prefix" : "New Prefix Template"}
                </h4>
                <Button variant="ghost" size="sm" className="h-6 text-xs px-2" onClick={resetForm}>
                  Cancel
                </Button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <Label htmlFor="prefix-name" className="text-xs font-medium">
                    Prefix Name / Label <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="prefix-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Workspace Rental, Meeting Room 01, Maintenance Fee"
                    className="mt-1 h-8 text-xs"
                    autoFocus
                  />
                </div>

                <div>
                  <Label htmlFor="prefix-desc" className="text-xs font-medium">
                    Description (Main text)
                  </Label>
                  <Input
                    id="prefix-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Office Suite Rental - Fixed Term"
                    className="mt-1 h-8 text-xs"
                  />
                </div>

                <div>
                  <Label htmlFor="prefix-desc-detail" className="text-xs font-medium">
                    Sub-detail (Description detail)
                  </Label>
                  <Textarea
                    id="prefix-desc-detail"
                    value={descriptionDetail}
                    onChange={(e) => setDescriptionDetail(e.target.value)}
                    placeholder="e.g. Room specifications, floor level, access timeline"
                    className="mt-1 text-xs"
                    rows={2}
                  />
                </div>

                <div>
                  <Label htmlFor="prefix-note" className="text-xs font-medium">
                    Note / Terms
                  </Label>
                  <Textarea
                    id="prefix-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Payment due within 7 days. Non-refundable."
                    className="mt-1 text-xs"
                    rows={2}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" size="sm" onClick={resetForm} disabled={saving} className="h-8 text-xs">
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleSave} disabled={saving} className="h-8 text-xs font-semibold gap-1.5">
                    {saving && <Loader2 className="size-3 animate-spin" />}
                    {editingId ? "Update Prefix" : "Save Prefix"}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* List of existing prefixes */}
          {loading ? (
            <div className="flex items-center justify-center py-8 text-xs text-muted-foreground gap-2">
              <Loader2 className="size-4 animate-spin text-primary" />
              Loading prefixes...
            </div>
          ) : prefixes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground space-y-2">
              <p>No invoice detail prefixes configured yet.</p>
              <Button size="sm" variant="outline" onClick={handleStartAdd} className="h-7 text-xs">
                Create first prefix
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {prefixes.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg border border-border/80 bg-card p-3 shadow-xs hover:border-primary/40 transition-colors flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground text-sm">{p.name}</span>
                    </div>
                    {p.description && (
                      <p className="text-muted-foreground truncate">
                        <span className="font-medium text-foreground/80">Desc: </span>
                        {p.description}
                      </p>
                    )}
                    {p.descriptionDetail && (
                      <p className="text-muted-foreground truncate">
                        <span className="font-medium text-foreground/80">Detail: </span>
                        {p.descriptionDetail}
                      </p>
                    )}
                    {p.note && (
                      <p className="text-muted-foreground truncate">
                        <span className="font-medium text-foreground/80">Note: </span>
                        {p.note}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-7 p-0 text-muted-foreground hover:text-foreground"
                      onClick={() => handleStartEdit(p)}
                      title="Edit"
                    >
                      <Edit2 className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-7 p-0 text-muted-foreground hover:text-rose-600"
                      onClick={() => handleDelete(p)}
                      title="Delete"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="shrink-0 pt-3 border-t flex justify-end">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
