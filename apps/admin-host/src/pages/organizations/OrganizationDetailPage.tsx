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
  ErrorState,
  Input,
  Label,
  showToast,
  Skeleton,
} from "@repo/ui";
import { Pencil, Trash2 } from "lucide-react";
import {
  clearOrganizationIdCookie,
  readOrganizationIdFromCookie,
} from "@repo/auth-shared";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@/components/shell/PageHeader";
import type { OrganizationDto } from "@/shared/types/organization.types";
import { organizationService } from "@/shared/services/organization.service";
import { emitOrganizationsDirectoryChanged } from "@/lib/admin-organizations-changed";

function parseOrgId(param: string | undefined): number | undefined {
  if (param == null || param === "") return undefined;
  const n = Number(param);
  if (!Number.isInteger(n) || n < 1) return undefined;
  return n;
}

function errMsg(e: unknown): string {
  if (e instanceof AxiosError) {
    return (
      (e.response?.data as { message?: string } | undefined)?.message ||
      e.message
    );
  }
  if (e instanceof Error) return e.message;
  return "Could not load organization";
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-stone-100 py-3 last:border-b-0 sm:grid sm:grid-cols-[minmax(120px,180px)_1fr] sm:gap-4">
      <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-stone-900 sm:mt-0">{value}</dd>
    </div>
  );
}

export function OrganizationDetailPage() {
  const { organizationId: idParam } = useParams<{ organizationId: string }>();
  const orgId = parseOrgId(idParam);
  const navigate = useNavigate();

  const [org, setOrg] = useState<OrganizationDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [editing, setEditing] = useState(false);
  const [formName, setFormName] = useState("");
  const [formCode, setFormCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (orgId === undefined) return;
    setLoading(true);
    setError(null);
    try {
      const data = await organizationService.getById(orgId);
      setOrg(data);
      setFormName(data.name);
      setFormCode(data.code ?? "");
    } catch (e: unknown) {
      setError(new Error(errMsg(e)));
      setOrg(null);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSave = async () => {
    if (orgId === undefined || !org) return;
    const name = formName.trim();
    if (!name) {
      showToast.error({ title: "Name is required" });
      return;
    }
    const code = formCode.trim() || undefined;
    setSaving(true);
    try {
      const updated = await organizationService.update(orgId, { name, code });
      setOrg(updated);
      setEditing(false);
      showToast.success({ title: "Organization updated" });
      emitOrganizationsDirectoryChanged();
    } catch (e: unknown) {
      showToast.error({ title: errMsg(e) });
    } finally {
      setSaving(false);
    }
  };

  const onConfirmDelete = async () => {
    if (orgId === undefined) return;
    setDeleting(true);
    try {
      await organizationService.remove(orgId);
      if (readOrganizationIdFromCookie() === String(orgId)) {
        clearOrganizationIdCookie();
      }
      showToast.success({ title: "Organization deleted" });
      setRemoveOpen(false);
      emitOrganizationsDirectoryChanged({ removedId: orgId });
      navigate("/organizations");
    } catch (e: unknown) {
      showToast.error({ title: errMsg(e) });
    } finally {
      setDeleting(false);
    }
  };

  if (orgId === undefined) {
    return (
      <div className="space-y-4">
        <PageHeader
          breadcrumbs={[
            { label: "Organizations", to: "/organizations" },
            { label: "Invalid" },
          ]}
          title="Invalid organization"
        />
        <ErrorState
          variant="muted"
          title="Bad link"
          description="The organization id in the URL is not valid."
        >
          <Button variant="outline" size="sm" asChild>
            <Link to="/organizations">Back to list</Link>
          </Button>
        </ErrorState>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Organizations", to: "/organizations" },
          { label: org?.name ?? `Organization #${orgId}` },
        ]}
        title={loading ? "Organization" : org?.name ?? "Organization"}
        description={
          org?.code?.trim()
            ? `Code: ${org.code.trim()} · Id #${orgId}`
            : `Workspace #${orgId}`
        }
        actions={
          org && !editing ? (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => setEditing(true)}
              >
                <Pencil className="size-3.5" />
                Edit
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 text-destructive hover:text-destructive"
                onClick={() => setRemoveOpen(true)}
              >
                <Trash2 className="size-3.5" />
                Delete
              </Button>
            </div>
          ) : null
        }
      />

      {loading ? (
        <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ) : error ? (
        <ErrorState variant="muted" title="Could not load organization" description={error.message}>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            Retry
          </Button>
        </ErrorState>
      ) : org ? (
        <>
          {editing ? (
            <div className="space-y-5 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-stone-900">Edit organization</h2>
              <div className="max-w-md space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="org-detail-name">Name</Label>
                  <Input
                    id="org-detail-name"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="h-11"
                    autoComplete="organization"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-detail-code">Code (optional)</Label>
                  <Input
                    id="org-detail-code"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    className="h-11"
                    autoComplete="off"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditing(false);
                    setFormName(org.name);
                    setFormCode(org.code ?? "");
                  }}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button type="button" onClick={() => void onSave()} disabled={saving}>
                  {saving ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </div>
          ) : (
            <dl className="rounded-xl border border-stone-200 bg-white px-5 py-2 shadow-sm sm:px-6">
              <MetaRow label="Organization id" value={String(org.id)} />
              <MetaRow label="Name" value={org.name} />
              <MetaRow label="Code" value={org.code?.trim() || "—"} />
              <MetaRow label="Created at" value={org.createdAt?.trim() || "—"} />
              <MetaRow label="Updated at" value={org.updatedAt?.trim() || "—"} />
            </dl>
          )}

          <AlertDialog open={removeOpen} onOpenChange={(o) => !deleting && setRemoveOpen(o)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this organization?</AlertDialogTitle>
                <AlertDialogDescription>
                  {org ? `“${org.name}” will be removed permanently.` : null}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={deleting}
                  onClick={() => void onConfirmDelete()}
                >
                  {deleting ? "Deleting…" : "Delete"}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </div>
  );
}
