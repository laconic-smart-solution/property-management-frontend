import { useCallback, useEffect, useState } from "react";
import { AxiosError } from "axios";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  Input,
  Label,
  showToast,
  Skeleton,
} from "@repo/ui";
import { ChevronLeft, Pencil, Plus, Trash2, X } from "lucide-react";
import type { OrganizationDto } from "@/shared/types/organization.types";
import { organizationService } from "@/shared/services/organization.service";

type View =
  | { kind: "list" }
  | { kind: "form"; mode: "create" }
  | { kind: "form"; mode: "edit"; org: OrganizationDto };

function errorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return (
      (e.response?.data as { message?: string } | undefined)?.message ||
      e.message
    );
  }
  if (e instanceof Error) return e.message;
  return "Something went wrong";
}

type OrganizationManagementDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOrganizationsChanged: () => void;
  onOrganizationRemoved: (id: number) => void;
};

export function OrganizationManagementDialog({
  open,
  onOpenChange,
  onOrganizationsChanged,
  onOrganizationRemoved,
}: OrganizationManagementDialogProps) {
  const [rows, setRows] = useState<OrganizationDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<View>({ kind: "list" });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formName, setFormName] = useState("");
  const [formCode, setFormCode] = useState("");
  const [removeTarget, setRemoveTarget] = useState<OrganizationDto | null>(
    null,
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await organizationService.listAll();
      setRows(data);
    } catch (e: unknown) {
      showToast.error({ title: errorMessage(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) {
      setView({ kind: "list" });
      return;
    }
    void load();
  }, [open, load]);

  const startCreate = () => {
    setFormName("");
    setFormCode("");
    setView({ kind: "form", mode: "create" });
  };

  const startEdit = (org: OrganizationDto) => {
    setFormName(org.name);
    setFormCode(org.code ?? "");
    setView({ kind: "form", mode: "edit", org });
  };

  const backToList = () => {
    setView({ kind: "list" });
  };

  const onSubmitForm = async () => {
    const name = formName.trim();
    if (!name) {
      showToast.error({ title: "Name is required" });
      return;
    }
    const code = formCode.trim() || undefined;
    setSaving(true);
    try {
      if (view.kind === "form" && view.mode === "create") {
        await organizationService.create({ name, code });
        showToast.success({ title: "Organization created" });
      } else if (view.kind === "form" && view.mode === "edit") {
        await organizationService.update(view.org.id, { name, code });
        showToast.success({ title: "Organization updated" });
      }
      onOrganizationsChanged();
      await load();
      setView({ kind: "list" });
    } catch (e: unknown) {
      showToast.error({ title: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!removeTarget) return;
    setDeleting(true);
    try {
      await organizationService.remove(removeTarget.id);
      showToast.success({ title: "Organization deleted" });
      onOrganizationRemoved(removeTarget.id);
      onOrganizationsChanged();
      setRemoveTarget(null);
      await load();
    } catch (e: unknown) {
      showToast.error({ title: errorMessage(e) });
    } finally {
      setDeleting(false);
    }
  };

  const isForm = view.kind === "form";
  const formTitle =
    isForm && view.mode === "create"
      ? "New workspace"
      : isForm && view.mode === "edit"
        ? "Edit workspace"
        : "Workspaces";

  return (
    <>
      <Drawer
        open={open}
        onOpenChange={onOpenChange}
        shouldScaleBackground={false}
        dismissible
      >
        <DrawerContent className="h-full w-full min-h-0 max-w-md shadow-2xl sm:max-w-md">
          {isForm ? (
            <>
              <DrawerHeader className="shrink-0 space-y-0 border-b border-border/80 px-5 pb-4 pt-5 text-left sm:pt-6">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-9 gap-1 px-0 text-muted-foreground hover:text-foreground"
                    onClick={backToList}
                    disabled={saving}
                  >
                    <ChevronLeft className="size-4" />
                    List
                  </Button>
                  <DrawerClose asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9 shrink-0"
                      aria-label="Close"
                    >
                      <X className="size-4" />
                    </Button>
                  </DrawerClose>
                </div>
                <DrawerTitle className="text-xl font-semibold tracking-tight">
                  {formTitle}
                </DrawerTitle>
                <DrawerDescription className="text-sm text-muted-foreground">
                  {view.kind === "form" && view.mode === "create"
                    ? "Create a workspace that appears in the org switcher."
                    : "Update how this workspace appears for everyone."}
                </DrawerDescription>
              </DrawerHeader>
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
                <div className="space-y-2">
                  <Label htmlFor="org-name">Name</Label>
                  <Input
                    id="org-name"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    autoComplete="organization"
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-code">Code (optional)</Label>
                  <Input
                    id="org-code"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    autoComplete="off"
                    className="h-11"
                  />
                </div>
              </div>
              <DrawerFooter className="shrink-0 border-t border-border/80 bg-muted/15 px-5 py-4">
                <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={backToList}
                    disabled={saving}
                    className="w-full sm:w-auto"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={onSubmitForm}
                    disabled={saving}
                    className="w-full sm:w-auto"
                  >
                    {saving ? "Saving…" : "Save changes"}
                  </Button>
                </div>
              </DrawerFooter>
            </>
          ) : (
            <>
              <DrawerHeader className="shrink-0 space-y-0 border-b border-border/80 px-5 pb-4 pt-5 text-left sm:pt-6">
                <div className="mb-1 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1 pr-2">
                    <DrawerTitle className="text-xl font-semibold tracking-tight">
                      Workspaces
                    </DrawerTitle>
                    <DrawerDescription className="text-sm text-muted-foreground">
                      Shown in the sidebar switcher. One is active per session.
                    </DrawerDescription>
                  </div>
                  <DrawerClose asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9 shrink-0 -translate-y-0.5"
                      aria-label="Close"
                    >
                      <X className="size-4" />
                    </Button>
                  </DrawerClose>
                </div>
                <div className="pt-2">
                  <Button
                    type="button"
                    className="w-full gap-2 sm:w-auto"
                    onClick={startCreate}
                  >
                    <Plus className="size-4" />
                    Add workspace
                  </Button>
                </div>
              </DrawerHeader>
              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-18 w-full rounded-xl" />
                    <Skeleton className="h-18 w-full rounded-xl" />
                    <Skeleton className="h-18 w-full rounded-xl" />
                  </div>
                ) : rows.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 px-6 py-12 text-center">
                    <p className="text-sm font-medium text-foreground">
                      No workspaces yet
                    </p>
                    <p className="mb-4 mt-1 max-w-xs text-sm text-muted-foreground">
                      Create one to power the org switcher and API context.
                    </p>
                    <Button
                      type="button"
                      onClick={startCreate}
                      className="gap-2"
                    >
                      <Plus className="size-4" />
                      Add your first
                    </Button>
                  </div>
                ) : (
                  <ul className="space-y-2" role="list">
                    {rows.map((r) => (
                      <li
                        key={r.id}
                        className="flex items-stretch justify-between gap-3 rounded-xl border border-border/80 bg-card/40 p-3.5 transition-colors hover:bg-muted/30"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-semibold leading-snug text-foreground">
                            {r.name}
                          </p>
                          {r.code ? (
                            <p className="mt-0.5 truncate text-sm text-muted-foreground">
                              {r.code}
                            </p>
                          ) : (
                            <p className="mt-0.5 text-sm text-muted-foreground/80">
                              No code
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5 self-center">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-9 text-muted-foreground"
                            onClick={() => startEdit(r)}
                            aria-label={`Edit ${r.name}`}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-9 text-muted-foreground hover:text-destructive"
                            onClick={() => setRemoveTarget(r)}
                            aria-label={`Delete ${r.name}`}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <DrawerFooter className="shrink-0 border-t border-border/80 bg-muted/15 px-5 py-4">
                <div className="flex w-full justify-end">
                  <DrawerClose asChild>
                    <Button type="button" className="min-w-24">
                      Done
                    </Button>
                  </DrawerClose>
                </div>
              </DrawerFooter>
            </>
          )}
        </DrawerContent>
      </Drawer>

      <AlertDialog
        open={removeTarget != null}
        onOpenChange={(o) => !o && !deleting && setRemoveTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete workspace?</AlertDialogTitle>
            <AlertDialogDescription>
              {removeTarget
                ? `“${removeTarget.name}” will be removed permanently.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={() => void confirmDelete()}
            >
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
