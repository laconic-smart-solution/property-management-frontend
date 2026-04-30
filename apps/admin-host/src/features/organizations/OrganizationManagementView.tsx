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
  cn,
} from "@repo/ui";
import {
  Building2,
  Pencil,
  Plus,
  Trash2,
  ArrowRight,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  clearOrganizationIdCookie,
  readOrganizationIdFromCookie,
} from "@repo/auth-shared";
import type { OrganizationDto } from "@/shared/types/organization.types";
import { organizationService } from "@/shared/services/organization.service";
import { emitOrganizationsDirectoryChanged } from "@/lib/admin-organizations-changed";
import { OrganizationCreateDialog } from "@/features/organizations/OrganizationCreateDialog";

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

function orgInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${(parts[0]![0] ?? "").toUpperCase()}${(parts[1]![0] ?? "").toUpperCase()}`;
}

export type OrganizationManagementViewProps = {
  onOrganizationsChanged?: () => void;
  onOrganizationRemoved?: (id: number) => void;
};

export function OrganizationManagementView({
  onOrganizationsChanged,
  onOrganizationRemoved,
}: OrganizationManagementViewProps) {
  const [rows, setRows] = useState<OrganizationDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<OrganizationDto | null>(null);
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
    void load();
  }, [load]);

  const startCreate = () => {
    setCreateDialogOpen(true);
  };

  const startEdit = (org: OrganizationDto) => {
    setFormName(org.name);
    setFormCode(org.code ?? "");
    setEditingOrg(org);
    setEditDrawerOpen(true);
  };

  const handleEditDrawerOpenChange = (open: boolean) => {
    if (!open && saving) return;
    setEditDrawerOpen(open);
    if (!open) {
      setEditingOrg(null);
    }
  };

  const onSubmitEditForm = async () => {
    if (editingOrg == null) return;
    const name = formName.trim();
    if (!name) {
      showToast.error({ title: "Name is required" });
      return;
    }
    const code = formCode.trim() || undefined;
    setSaving(true);
    try {
      await organizationService.update(editingOrg.id, { name, code });
      showToast.success({ title: "Organization updated" });
      onOrganizationsChanged?.();
      await load();
      setEditDrawerOpen(false);
      setEditingOrg(null);
      emitOrganizationsDirectoryChanged();
    } catch (e: unknown) {
      showToast.error({ title: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  const handleOrganizationCreated = async () => {
    onOrganizationsChanged?.();
    await load();
    emitOrganizationsDirectoryChanged();
  };

  const confirmDelete = async () => {
    if (!removeTarget) return;
    const removedId = removeTarget.id;
    setDeleting(true);
    try {
      await organizationService.remove(removedId);
      showToast.success({ title: "Organization deleted" });
      if (readOrganizationIdFromCookie() === String(removedId)) {
        clearOrganizationIdCookie();
      }
      onOrganizationRemoved?.(removedId);
      onOrganizationsChanged?.();
      emitOrganizationsDirectoryChanged({ removedId });
      setRemoveTarget(null);
      await load();
    } catch (e: unknown) {
      showToast.error({ title: errorMessage(e) });
    } finally {
      setDeleting(false);
    }
  };

  const editFormTitle = "Edit organization";
  const editFormDescription =
    "Update how this workspace appears for everyone.";

  return (
    <>
      <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Shown in the sidebar switcher. One organization is active per
            session.
          </p>
          <Button type="button" className="gap-2" onClick={startCreate}>
            <Plus className="size-4" />
            Add organization
          </Button>
        </div>

        {loading ? (
          <ul
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            role="list"
            aria-busy="true"
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <li
                key={i}
                className="rounded-3xl border border-border bg-card p-5 text-card-foreground shadow-sm"
              >
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div className="flex items-center">
                    <Skeleton className="size-10 rounded-xl" />
                    <Skeleton className="-ml-3 size-9 rounded-full" />
                  </div>
                  <Skeleton className="size-11 shrink-0 rounded-full" />
                </div>
                <Skeleton className="mb-2 h-6 w-[85%]" />
                <Skeleton className="h-4 w-2/5" />
              </li>
            ))}
          </ul>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              No organizations yet
            </p>
            <p className="mb-4 mt-1 max-w-md text-sm text-muted-foreground">
              Create one to power the org switcher and API context.
            </p>
            <Button type="button" onClick={startCreate} className="gap-2">
              <Plus className="size-4" />
              Add your first
            </Button>
          </div>
        ) : (
          <ul
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            role="list"
          >
            {rows.map((r) => (
              <li key={r.id} className="list-none">
                <div
                  className={cn(
                    "rounded-3xl border border-border bg-card p-5 text-card-foreground shadow-sm",
                    "transition-shadow duration-200 hover:shadow-md",
                  )}
                >
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                        <Building2 className="size-[18px]" strokeWidth={1.75} />
                      </span>
                      <span
                        className={cn(
                          "-ml-3 flex size-9 shrink-0 items-center justify-center",
                          "rounded-full border-[3px] border-card bg-muted",
                          "text-[11px] font-bold tracking-tight text-muted-foreground shadow-sm",
                        )}
                      >
                        {orgInitials(r.name)}
                      </span>
                    </div>
                    <Button
                      size="icon"
                      className="size-11 shrink-0 rounded-full bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
                      asChild
                    >
                      <Link to={`/organizations/${r.id}`} title="View detail">
                        <ArrowRight className="size-5" aria-hidden />
                        <span className="sr-only">View detail · {r.name}</span>
                      </Link>
                    </Button>
                  </div>

                  <div className="min-w-0">
                    <Link
                      to={`/organizations/${r.id}`}
                      className="block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      <h3 className="text-balance text-lg font-bold leading-snug tracking-tight text-foreground">
                        {r.name}
                      </h3>
                      <p className="mt-2 text-sm font-medium text-muted-foreground">
                        {r.code?.trim() || "—"}
                      </p>
                    </Link>

                    <div className="mt-4 flex items-center gap-1 border-t border-border pt-3">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1.5 px-2 text-xs text-muted-foreground"
                        onClick={() => startEdit(r)}
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1.5 px-2 text-xs text-muted-foreground hover:text-destructive"
                        onClick={() => setRemoveTarget(r)}
                      >
                        <Trash2 className="size-3.5" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <OrganizationCreateDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreated={() => void handleOrganizationCreated()}
      />

      <Drawer
        open={editDrawerOpen}
        onOpenChange={handleEditDrawerOpenChange}
        shouldScaleBackground={false}
        dismissible={!saving}
      >
        <DrawerContent className="max-w-md border-border">
          <DrawerHeader className="border-border">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1.5 pr-2">
                <DrawerTitle className="text-foreground">
                  {editFormTitle}
                </DrawerTitle>
                <DrawerDescription>{editFormDescription}</DrawerDescription>
              </div>
              <DrawerClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9 shrink-0"
                  disabled={saving}
                  aria-label="Close"
                >
                  <X className="size-4" />
                </Button>
              </DrawerClose>
            </div>
          </DrawerHeader>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <div className="space-y-2">
              <Label htmlFor="org-name-drawer">Name</Label>
              <Input
                id="org-name-drawer"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                autoComplete="organization"
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="org-code-drawer">Code (optional)</Label>
              <Input
                id="org-code-drawer"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                autoComplete="off"
                className="h-11"
              />
            </div>
          </div>
          <DrawerFooter className="border-border">
            <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleEditDrawerOpenChange(false)}
                disabled={saving}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void onSubmitEditForm()}
                disabled={saving}
                className="w-full sm:w-auto"
              >
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <AlertDialog
        open={removeTarget != null}
        onOpenChange={(o) => !o && !deleting && setRemoveTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete organization?</AlertDialogTitle>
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
