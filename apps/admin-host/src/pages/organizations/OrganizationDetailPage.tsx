import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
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
  Checkbox,
  ErrorState,
  Input,
  Label,
  showToast,
  Skeleton,
} from "@repo/ui";
import { Pencil, Trash2, Layers, RefreshCw, Package } from "lucide-react";
import {
  clearOrganizationIdCookie,
  readOrganizationIdFromCookie,
} from "@repo/auth-shared";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@/components/shell/PageHeader";
import type { OrganizationDto } from "@/shared/types/organization.types";
import type { RbacModuleDto } from "@/shared/types/rbac-module.types";
import { organizationService } from "@/shared/services/organization.service";
import { organizationModuleService } from "@/shared/services/organization-module.service";
import { emitOrganizationsDirectoryChanged } from "@/lib/admin-organizations-changed";

const MODULE_CATALOG_PAGE_SIZE = 200;
const ORG_MODULE_PAGE_SIZE = 200;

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

function formatDateTime(iso: string | undefined): string {
  if (!iso?.trim()) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

function setsEqual(a: Set<number>, b: Set<number>): boolean {
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

async function fetchAllAssignedModuleIds(
  organizationId: number,
): Promise<Set<number>> {
  const ids = new Set<number>();
  let pageNumber = 1;
  let totalPages = 1;
  do {
    const { items, meta } =
      await organizationModuleService.pageOrganizationModules({
        pageNumber,
        pageSize: ORG_MODULE_PAGE_SIZE,
        sortBy: "id",
        sortOrder: "ASC",
        filter: { organizationId },
      });
    for (const row of items) {
      if (row.moduleId != null && row.moduleId > 0) ids.add(row.moduleId);
    }
    totalPages = Math.max(1, meta?.totalPages ?? 1);
    pageNumber += 1;
  } while (pageNumber <= totalPages);
  return ids;
}

async function fetchAllCatalogModules(): Promise<RbacModuleDto[]> {
  const collected: RbacModuleDto[] = [];
  let pageNumber = 1;
  let totalPages = 1;
  do {
    const { items, meta } = await organizationModuleService.pageModules({
      pageNumber,
      pageSize: MODULE_CATALOG_PAGE_SIZE,
      sortBy: "name",
      sortOrder: "ASC",
      filter: {},
    });
    collected.push(...items);
    totalPages = Math.max(1, meta?.totalPages ?? 1);
    pageNumber += 1;
  } while (pageNumber <= totalPages);
  return collected;
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-stone-100 py-2.5 last:border-b-0">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm font-medium text-stone-900">{value}</dd>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            {label}
          </p>
          <p className="text-2xl font-semibold tabular-nums tracking-tight text-stone-900">
            {value}
          </p>
          {hint ? <p className="text-xs text-stone-500">{hint}</p> : null}
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-stone-600">
          <Icon className="size-5" aria-hidden />
        </span>
      </div>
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

  const [catalog, setCatalog] = useState<RbacModuleDto[]>([]);
  const [baselineModuleIds, setBaselineModuleIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [draftModuleIds, setDraftModuleIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [modulesLoading, setModulesLoading] = useState(false);
  const [modulesError, setModulesError] = useState<string | null>(null);
  const [modulesSaving, setModulesSaving] = useState(false);
  const [moduleSearchDraft, setModuleSearchDraft] = useState("");
  const [moduleSearch, setModuleSearch] = useState("");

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

  useEffect(() => {
    const t = window.setTimeout(
      () => setModuleSearch(moduleSearchDraft.trim()),
      300,
    );
    return () => window.clearTimeout(t);
  }, [moduleSearchDraft]);

  const loadModulesAccess = useCallback(async () => {
    if (orgId === undefined) return;
    setModulesLoading(true);
    setModulesError(null);
    try {
      const [assignedIds, modules] = await Promise.all([
        fetchAllAssignedModuleIds(orgId),
        fetchAllCatalogModules(),
      ]);
      setBaselineModuleIds(assignedIds);
      setDraftModuleIds(new Set(assignedIds));
      setCatalog(modules);
    } catch (e: unknown) {
      const msg = errMsg(e);
      setModulesError(msg);
      setCatalog([]);
      setBaselineModuleIds(new Set());
      setDraftModuleIds(new Set());
    } finally {
      setModulesLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    void loadModulesAccess();
  }, [loadModulesAccess]);

  const modulesDirty = useMemo(
    () => !setsEqual(draftModuleIds, baselineModuleIds),
    [draftModuleIds, baselineModuleIds],
  );

  const filteredCatalog = useMemo(() => {
    const q = moduleSearch.toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.description?.toLowerCase().includes(q) ?? false),
    );
  }, [catalog, moduleSearch]);

  const toggleDraftModule = (moduleId: number) => {
    setDraftModuleIds((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  };

  const onSaveModules = async () => {
    if (orgId === undefined) return;
    const moduleIds = [...draftModuleIds].sort((a, b) => a - b);
    if (moduleIds.length === 0) {
      showToast.error({
        title: "Select at least one module",
        description:
          "The API requires at least one module. Add modules or undo changes.",
      });
      return;
    }
    setModulesSaving(true);
    try {
      await organizationModuleService.replaceOrganizationModules(
        orgId,
        moduleIds,
      );
      setBaselineModuleIds(new Set(draftModuleIds));
      showToast.success({ title: "Module access updated" });
    } catch (e: unknown) {
      showToast.error({ title: errMsg(e) });
    } finally {
      setModulesSaving(false);
    }
  };

  const onSave = async () => {
    if (orgId === undefined || !org) return;
    const name = formName.trim();
    if (!name) {
      showToast.error({ title: "Name is required" });
      return;
    }
    const code = formCode.trim();
    if (!code) {
      showToast.error({ title: "Code is required" });
      return;
    }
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
        title={loading ? "Organization" : (org?.name ?? "Organization")}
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
        <ErrorState
          variant="muted"
          title="Could not load organization"
          description={error.message}
        >
          <Button variant="outline" size="sm" onClick={() => void load()}>
            Retry
          </Button>
        </ErrorState>
      ) : org ? (
        <>
          {editing ? (
            <div className="space-y-5 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-stone-900">
                Edit organization
              </h2>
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
                  <Label htmlFor="org-detail-code">Code</Label>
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
                <Button
                  type="button"
                  onClick={() => void onSave()}
                  disabled={saving}
                >
                  {saving ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,260px)_1fr]">
              <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
                <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
                  <h2 className="text-sm font-semibold text-stone-900">
                    Workspace
                  </h2>
                  <p className="mt-1 text-xs text-stone-500">
                    Directory metadata for this organization.
                  </p>
                  <dl className="mt-4">
                    <MetaRow label="Organization id" value={String(org.id)} />
                    <MetaRow label="Name" value={org.name} />
                    <MetaRow label="Code" value={org.code?.trim() || "—"} />
                    <MetaRow
                      label="Created"
                      value={formatDateTime(org.createdAt)}
                    />
                    <MetaRow
                      label="Updated"
                      value={formatDateTime(org.updatedAt)}
                    />
                  </dl>
                </div>
              </aside>

              <div className="min-w-0 space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <StatCard
                    label="Modules enabled"
                    value={modulesLoading ? "…" : draftModuleIds.size}
                    hint={
                      modulesDirty
                        ? "Unsaved changes — use Save in Modules"
                        : "Checked modules in the grid"
                    }
                    icon={Layers}
                  />
                  <StatCard
                    label="Module catalog"
                    value={modulesLoading ? "…" : catalog.length}
                    hint="All modules available in RBAC"
                    icon={Package}
                  />
                </div>

                <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
                  <div className="flex flex-col gap-4 border-b border-stone-100 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5">
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-stone-900">
                        Modules
                      </h2>
                      <p className="mt-0.5 text-xs text-stone-500">
                        Choose which modules this workspace can access. Saving
                        replaces the full list on the server (at least one must
                        stay selected).
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      {modulesDirty ? (
                        <Button
                          type="button"
                          size="sm"
                          className="w-full sm:w-auto"
                          disabled={modulesSaving || modulesLoading}
                          onClick={() => void onSaveModules()}
                        >
                          {modulesSaving ? "Saving…" : "Save changes"}
                        </Button>
                      ) : null}
                      <Input
                        placeholder="Search modules…"
                        value={moduleSearchDraft}
                        onChange={(e) => setModuleSearchDraft(e.target.value)}
                        className="h-10 w-full sm:w-56"
                        aria-label="Search modules"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="shrink-0 gap-1.5"
                        disabled={modulesLoading}
                        onClick={() => void loadModulesAccess()}
                      >
                        <RefreshCw
                          className={`size-3.5 ${modulesLoading ? "animate-spin" : ""}`}
                          aria-hidden
                        />
                        Refresh
                      </Button>
                    </div>
                  </div>

                  {modulesError ? (
                    <div className="px-5 py-8 text-center">
                      <p className="text-sm text-red-600">{modulesError}</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => void loadModulesAccess()}
                      >
                        Retry
                      </Button>
                    </div>
                  ) : modulesLoading && catalog.length === 0 ? (
                    <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <Skeleton key={i} className="h-24 w-full rounded-xl" />
                      ))}
                    </div>
                  ) : (
                    <>
                      {filteredCatalog.length === 0 ? (
                        <p className="px-5 py-10 text-center text-sm text-stone-500">
                          No modules match this filter.
                        </p>
                      ) : (
                        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                          {filteredCatalog.map((m) => (
                            <label
                              key={m.id}
                              className="flex cursor-pointer gap-3 rounded-xl border border-stone-200 bg-stone-50/50 p-3 transition-colors hover:bg-stone-50 has-disabled:cursor-not-allowed has-disabled:opacity-60"
                            >
                              <Checkbox
                                checked={draftModuleIds.has(m.id)}
                                disabled={modulesSaving || modulesLoading}
                                onCheckedChange={() => toggleDraftModule(m.id)}
                                className="mt-0.5"
                                aria-labelledby={`mod-grid-${m.id}`}
                              />
                              <span className="min-w-0 flex-1">
                                <span
                                  id={`mod-grid-${m.id}`}
                                  className="font-medium text-stone-900"
                                >
                                  {m.name}
                                </span>
                                {m.description?.trim() ? (
                                  <span className="mt-0.5 line-clamp-3 block text-xs text-stone-500">
                                    {m.description}
                                  </span>
                                ) : null}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                      <div className="border-t border-stone-100 px-4 py-3 sm:px-5">
                        <p className="text-xs text-stone-500">
                          Showing {filteredCatalog.length} of {catalog.length}{" "}
                          in catalog
                          {moduleSearch ? " (filtered)" : ""}
                          {modulesDirty ? " · unsaved changes" : ""}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          <AlertDialog
            open={removeOpen}
            onOpenChange={(o) => !deleting && setRemoveOpen(o)}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this organization?</AlertDialogTitle>
                <AlertDialogDescription>
                  {org ? `“${org.name}” will be removed permanently.` : null}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleting}>
                  Cancel
                </AlertDialogCancel>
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
