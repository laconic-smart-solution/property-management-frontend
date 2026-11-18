import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AxiosError } from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
  Textarea,
} from "@repo/ui";
import { Pencil, Trash2, Layers, RefreshCw, Package, Upload, Image as ImageIcon, Loader2 } from "lucide-react";
import { useRef } from "react";
import {
  clearOrganizationIdCookie,
  readOrganizationIdFromCookie,
} from "@repo/auth-shared";
import { useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@/components/shell/PageHeader";
import type { OrganizationDto } from "@/shared/types/organization.types";
import type { RbacModuleDto } from "@/shared/types/rbac-module.types";
import { organizationService } from "@/shared/services/organization.service";
import { organizationModuleService } from "@/shared/services/organization-module.service";
import { emitOrganizationsDirectoryChanged } from "@/lib/admin-organizations-changed";
import { uploadLilyImageFile } from "@/shared/api/lily-image-client";
import { LilyAuthenticatedFileImage } from "@/pages/billing/LilyAuthenticatedFileImage";
import {
  companyTaxIdDigitsOnly,
  companyTaxIdFieldError,
  companyTaxIdForApi,
} from "@/lib/organization-company-tax-id";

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

function selectedFromModules(modules: RbacModuleDto[]): Set<number> {
  const s = new Set<number>();
  for (const m of modules) {
    if (m.associated === true) s.add(m.id);
  }
  return s;
}

function MetaRow({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="border-b border-stone-100 py-2.5 last:border-b-0">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
        {label}
      </dt>
      <dd
        className={`mt-0.5 text-sm font-medium text-stone-900 ${valueClassName ?? ""}`}
      >
        {value}
      </dd>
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

const qkOrg = (id: number) => ["admin-organization", id] as const;
const qkOrgModules = (id: number) => ["admin-organization-modules", id] as const;

export function OrganizationDetailPage() {
  const { organizationId: idParam } = useParams<{ organizationId: string }>();
  const orgId = parseOrgId(idParam);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [editing, setEditing] = useState(false);
  const [formName, setFormName] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formCompanyTaxId, setFormCompanyTaxId] = useState("");
  const [formRegisteredAddress, setFormRegisteredAddress] = useState("");
  const [formContactPhone, setFormContactPhone] = useState("");
  const [formContactEmail, setFormContactEmail] = useState("");
  const [formLogoUrl, setFormLogoUrl] = useState("");
  const [formStampImageUrl, setFormStampImageUrl] = useState("");
  const [formSignatoryName, setFormSignatoryName] = useState("");
  const [formSignatoryNameEn, setFormSignatoryNameEn] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingStamp, setUploadingStamp] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [moduleSearchDraft, setModuleSearchDraft] = useState("");
  const [moduleSearch, setModuleSearch] = useState("");

  /** Local selection overrides; `undefined` means “follow server `associated` flags”. */
  const [draftModuleIds, setDraftModuleIds] = useState<Set<number> | undefined>(
    undefined,
  );

  useEffect(() => {
    const t = window.setTimeout(
      () => setModuleSearch(moduleSearchDraft.trim()),
      300,
    );
    return () => window.clearTimeout(t);
  }, [moduleSearchDraft]);

  const orgQuery = useQuery({
    queryKey: orgId != null ? qkOrg(orgId) : ["admin-organization", "none"],
    queryFn: () => organizationService.getById(orgId!),
    enabled: orgId != null,
  });

  const modulesQuery = useQuery({
    queryKey: orgId != null ? qkOrgModules(orgId) : ["admin-organization-modules", "none"],
    queryFn: () => organizationModuleService.listModulesForOrganization(orgId!),
    enabled: orgId != null,
  });

  const org = orgQuery.data ?? null;
  const modules = modulesQuery.data ?? [];

  const serverModuleIds = useMemo(() => selectedFromModules(modules), [modules]);

  const effectiveModuleIds = draftModuleIds ?? serverModuleIds;

  const modulesDirty =
    draftModuleIds !== undefined && !setsEqual(draftModuleIds, serverModuleIds);

  useEffect(() => {
    if (!org || editing) return;
    setFormName(org.name);
    setFormCode(org.code ?? "");
    setFormCompanyTaxId(companyTaxIdDigitsOnly(org.companyTaxId));
    setFormRegisteredAddress(org.registeredAddress?.trim() ?? "");
    setFormContactPhone(org.contactPhone?.trim() ?? "");
    setFormContactEmail(org.contactEmail?.trim() ?? "");
    setFormLogoUrl(org.logoUrl?.trim() ?? "");
    setFormStampImageUrl(org.stampImageUrl?.trim() ?? "");
    setFormSignatoryName(org.signatoryName?.trim() ?? "");
    setFormSignatoryNameEn(org.signatoryNameEn?.trim() ?? "");
  }, [org, editing]);

  const updateOrgMutation = useMutation({
    mutationFn: (body: {
      name: string;
      code: string;
      companyTaxId: string | null;
      registeredAddress: string | null;
      contactPhone: string | null;
      contactEmail: string | null;
      logoUrl: string | null;
      stampImageUrl: string | null;
      signatoryName: string | null;
      signatoryNameEn: string | null;
    }) => organizationService.update(orgId!, body),
    onSuccess: (updated: OrganizationDto) => {
      if (orgId != null) queryClient.setQueryData(qkOrg(orgId), updated);
      showToast.success({ title: "Organization updated" });
      emitOrganizationsDirectoryChanged();
      setEditing(false);
    },
    onError: (e) => showToast.error({ title: errMsg(e) }),
  });

  const saveModulesMutation = useMutation({
    mutationFn: (moduleIds: number[]) =>
      organizationModuleService.replaceOrganizationModules(orgId!, moduleIds),
    onSuccess: async () => {
      showToast.success({ title: "Module access updated" });
      setDraftModuleIds(undefined);
      if (orgId != null) {
        await queryClient.invalidateQueries({ queryKey: qkOrgModules(orgId) });
      }
    },
    onError: (e) => showToast.error({ title: errMsg(e) }),
  });

  const deleteOrgMutation = useMutation({
    mutationFn: () => organizationService.remove(orgId!),
    onSuccess: () => {
      if (orgId != null && readOrganizationIdFromCookie() === String(orgId)) {
        clearOrganizationIdCookie();
      }
      showToast.success({ title: "Organization deleted" });
      setRemoveOpen(false);
      if (orgId != null) emitOrganizationsDirectoryChanged({ removedId: orgId });
      navigate("/organizations");
    },
    onError: (e) => showToast.error({ title: errMsg(e) }),
  });

  const filteredModules = useMemo(() => {
    const q = moduleSearch.toLowerCase();
    if (!q) return modules;
    return modules.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.description?.toLowerCase().includes(q) ?? false),
    );
  }, [modules, moduleSearch]);

  const toggleModule = (moduleId: number) => {
    setDraftModuleIds((prev) => {
      const base = new Set(prev ?? serverModuleIds);
      if (base.has(moduleId)) base.delete(moduleId);
      else base.add(moduleId);
      return base;
    });
  };

  const onSaveOrg = () => {
    if (orgId == null || !org) return;
    const name = formName.trim();
    const code = formCode.trim();
    if (!name) {
      showToast.error({ title: "Name is required" });
      return;
    }
    if (!code) {
      showToast.error({ title: "Code is required" });
      return;
    }
    const taxErr = companyTaxIdFieldError(formCompanyTaxId);
    if (taxErr) {
      showToast.error({ title: taxErr });
      return;
    }
    updateOrgMutation.mutate({
      name,
      code,
      companyTaxId: companyTaxIdForApi(formCompanyTaxId),
      registeredAddress: formRegisteredAddress.trim() || null,
      contactPhone: formContactPhone.trim() || null,
      contactEmail: formContactEmail.trim() || null,
      logoUrl: formLogoUrl.trim() || null,
      stampImageUrl: formStampImageUrl.trim() || null,
      signatoryName: formSignatoryName.trim() || null,
      signatoryNameEn: formSignatoryNameEn.trim() || null,
    });
  };

  const onSaveModules = () => {
    if (orgId == null) return;
    const moduleIds = [...effectiveModuleIds].sort((a, b) => a - b);
    if (moduleIds.length === 0) {
      showToast.error({
        title: "Select at least one module",
        description:
          "The API requires at least one module. Add modules or undo changes.",
      });
      return;
    }
    saveModulesMutation.mutate(moduleIds);
  };

  const modulesBusy =
    modulesQuery.isLoading ||
    modulesQuery.isFetching ||
    saveModulesMutation.isPending;

  if (orgId === undefined) {
    return (
      <div className="space-y-6">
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
        />
      </div>
    );
  }

  const orgLoading = orgQuery.isLoading;
  const orgError = orgQuery.error;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Organizations", to: "/organizations" },
          { label: org?.name ?? `Organization #${orgId}` },
        ]}
        title={orgLoading ? "Organization" : (org?.name ?? "Organization")}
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

      {orgLoading ? (
        <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ) : orgError ? (
        <ErrorState
          variant="muted"
          title="Could not load organization"
          description={errMsg(orgError)}
        >
          <Button
            variant="outline"
            size="sm"
            onClick={() => void orgQuery.refetch()}
          >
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
                <div className="space-y-2">
                  <Label htmlFor="org-detail-tax-id">Company tax ID</Label>
                  <p className="text-xs text-stone-500">
                    Optional. When set, exactly 13 digits (e.g. Thai corporate tax ID).
                  </p>
                  <Input
                    id="org-detail-tax-id"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="13 digits"
                    maxLength={13}
                    value={formCompanyTaxId}
                    onChange={(e) =>
                      setFormCompanyTaxId(
                        e.target.value.replace(/\D/g, "").slice(0, 13),
                      )
                    }
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-detail-address">Registered address</Label>
                  <Textarea
                    id="org-detail-address"
                    value={formRegisteredAddress}
                    onChange={(e) => setFormRegisteredAddress(e.target.value)}
                    rows={3}
                    className="min-h-0 resize-y"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="org-detail-phone">Contact phone</Label>
                    <Input
                      id="org-detail-phone"
                      type="tel"
                      value={formContactPhone}
                      onChange={(e) => setFormContactPhone(e.target.value)}
                      className="h-11"
                      autoComplete="tel"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="org-detail-email">Contact email</Label>
                    <Input
                      id="org-detail-email"
                      type="email"
                      value={formContactEmail}
                      onChange={(e) => setFormContactEmail(e.target.value)}
                      className="h-11"
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div className="space-y-1 pt-2">
                  <h3 className="text-sm font-semibold text-stone-900">Invoice defaults</h3>
                  <p className="text-xs text-stone-500">
                    Logo, stamp, and “in the name of” lines are copied onto new invoices and receipts.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Company logo</Label>
                  <p className="text-xs text-muted-foreground">
                    This logo automatically appears on all invoices and receipts issued by this organization.
                  </p>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={updateOrgMutation.isPending || uploadingLogo}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingLogo(true);
                      try {
                        const url = await uploadLilyImageFile(file, "organization/logo");
                        setFormLogoUrl(url);
                        showToast.success({ title: "Company logo uploaded" });
                      } catch (err) {
                        showToast.error({
                          title: "Failed to upload logo",
                          description: err instanceof Error ? err.message : undefined,
                        });
                      } finally {
                        setUploadingLogo(false);
                        if (logoInputRef.current) logoInputRef.current.value = "";
                      }
                    }}
                  />
                  {formLogoUrl ? (
                    <div className="flex items-center gap-4 rounded-xl border border-stone-200 bg-stone-50/50 p-4">
                      <div className="relative flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-white p-2">
                        <LilyAuthenticatedFileImage
                          source={formLogoUrl}
                          alt="Organization logo"
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={updateOrgMutation.isPending || uploadingLogo}
                            onClick={() => logoInputRef.current?.click()}
                          >
                            <Upload className="mr-1.5 size-3.5" />
                            Change logo
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={updateOrgMutation.isPending || uploadingLogo}
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() => setFormLogoUrl("")}
                          >
                            <Trash2 className="mr-1.5 size-3.5" />
                            Remove
                          </Button>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          Logo ready to be saved
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => !uploadingLogo && !updateOrgMutation.isPending && logoInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          logoInputRef.current?.click();
                        }
                      }}
                      className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-200 bg-stone-50/50 p-6 text-center transition-colors hover:border-primary/50 hover:bg-stone-100/50"
                    >
                      {uploadingLogo ? (
                        <>
                          <Loader2 className="size-8 animate-spin text-primary" />
                          <p className="text-sm font-medium text-stone-900">Uploading logo…</p>
                        </>
                      ) : (
                        <>
                          <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <ImageIcon className="size-5" />
                          </div>
                          <p className="text-sm font-medium text-stone-900">
                            Click to upload organization logo
                          </p>
                          <p className="text-xs text-stone-500">
                            PNG, JPG, SVG or WebP up to 5MB
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Company stamp</Label>
                  <p className="text-xs text-muted-foreground">
                    Default stamp on invoices and receipts for this organization.
                  </p>
                  <input
                    ref={stampInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={updateOrgMutation.isPending || uploadingStamp}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingStamp(true);
                      try {
                        const url = await uploadLilyImageFile(file, "organization/stamp");
                        setFormStampImageUrl(url);
                        showToast.success({ title: "Company stamp uploaded" });
                      } catch (err) {
                        showToast.error({
                          title: "Failed to upload stamp",
                          description: err instanceof Error ? err.message : undefined,
                        });
                      } finally {
                        setUploadingStamp(false);
                        if (stampInputRef.current) stampInputRef.current.value = "";
                      }
                    }}
                  />
                  {formStampImageUrl ? (
                    <div className="flex items-center gap-4 rounded-xl border border-stone-200 bg-stone-50/50 p-4">
                      <div className="relative flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-white p-2">
                        <LilyAuthenticatedFileImage
                          source={formStampImageUrl}
                          alt="Organization stamp"
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={updateOrgMutation.isPending || uploadingStamp}
                            onClick={() => stampInputRef.current?.click()}
                          >
                            <Upload className="mr-1.5 size-3.5" />
                            Change stamp
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={updateOrgMutation.isPending || uploadingStamp}
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() => setFormStampImageUrl("")}
                          >
                            <Trash2 className="mr-1.5 size-3.5" />
                            Remove
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        !uploadingStamp &&
                        !updateOrgMutation.isPending &&
                        stampInputRef.current?.click()
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          stampInputRef.current?.click();
                        }
                      }}
                      className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-200 bg-stone-50/50 p-6 text-center transition-colors hover:border-primary/50 hover:bg-stone-100/50"
                    >
                      {uploadingStamp ? (
                        <>
                          <Loader2 className="size-8 animate-spin text-primary" />
                          <p className="text-sm font-medium text-stone-900">Uploading stamp…</p>
                        </>
                      ) : (
                        <>
                          <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <ImageIcon className="size-5" />
                          </div>
                          <p className="text-sm font-medium text-stone-900">
                            Click to upload organization stamp
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="org-detail-signatory-th">In the name of (Thai)</Label>
                  <p className="text-xs text-muted-foreground">
                    Default first line under the stamp on invoices (e.g. ในนามของบริษัท …).
                  </p>
                  <Input
                    id="org-detail-signatory-th"
                    value={formSignatoryName}
                    onChange={(e) => setFormSignatoryName(e.target.value)}
                    placeholder="ในนามของบริษัท ซีนิคฮับ จำกัด"
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-detail-signatory-en">In the name of (English)</Label>
                  <Input
                    id="org-detail-signatory-en"
                    value={formSignatoryNameEn}
                    onChange={(e) => setFormSignatoryNameEn(e.target.value)}
                    placeholder="In the name of Zenichub Co., Ltd"
                    className="h-11"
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
                    setFormCompanyTaxId(companyTaxIdDigitsOnly(org.companyTaxId));
                    setFormRegisteredAddress(org.registeredAddress?.trim() ?? "");
                    setFormContactPhone(org.contactPhone?.trim() ?? "");
                    setFormContactEmail(org.contactEmail?.trim() ?? "");
                    setFormLogoUrl(org.logoUrl?.trim() ?? "");
                    setFormStampImageUrl(org.stampImageUrl?.trim() ?? "");
                    setFormSignatoryName(org.signatoryName?.trim() ?? "");
                    setFormSignatoryNameEn(org.signatoryNameEn?.trim() ?? "");
                  }}
                  disabled={updateOrgMutation.isPending || uploadingLogo || uploadingStamp}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={onSaveOrg}
                  disabled={updateOrgMutation.isPending || uploadingLogo || uploadingStamp}
                >
                  {updateOrgMutation.isPending ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,260px)_1fr]">
              <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
                <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
                  {org.logoUrl ? (
                    <div className="mb-4 flex items-center justify-center rounded-lg border border-stone-100 bg-stone-50/50 p-3">
                      <LilyAuthenticatedFileImage
                        source={org.logoUrl}
                        alt={`${org.name} logo`}
                        className="max-h-24 max-w-full object-contain"
                      />
                    </div>
                  ) : null}
                  {org.stampImageUrl ? (
                    <div className="mb-4 flex items-center justify-center rounded-lg border border-stone-100 bg-stone-50/50 p-3">
                      <LilyAuthenticatedFileImage
                        source={org.stampImageUrl}
                        alt={`${org.name} stamp`}
                        className="max-h-16 max-w-full object-contain"
                      />
                    </div>
                  ) : null}
                  <h2 className="text-sm font-semibold text-stone-900">Workspace</h2>
                  <p className="mt-1 text-xs text-stone-500">
                    Directory metadata for this organization.
                  </p>
                  <dl className="mt-4">
                    <MetaRow label="Organization id" value={String(org.id)} />
                    <MetaRow label="Name" value={org.name} />
                    <MetaRow label="Code" value={org.code?.trim() || "—"} />
                    <MetaRow
                      label="Company tax ID"
                      value={org.companyTaxId?.trim() || "—"}
                    />
                    <MetaRow
                      label="Registered address"
                      value={org.registeredAddress?.trim() || "—"}
                      valueClassName="whitespace-pre-wrap break-words font-normal"
                    />
                    <MetaRow
                      label="Contact phone"
                      value={org.contactPhone?.trim() || "—"}
                    />
                    <MetaRow
                      label="Contact email"
                      value={org.contactEmail?.trim() || "—"}
                    />
                    <MetaRow
                      label="In the name of (Thai)"
                      value={org.signatoryName?.trim() || "—"}
                    />
                    <MetaRow
                      label="In the name of (English)"
                      value={org.signatoryNameEn?.trim() || "—"}
                    />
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
                    value={modulesBusy && modules.length === 0 ? "…" : effectiveModuleIds.size}
                    hint={
                      modulesDirty
                        ? "Unsaved changes"
                        : "From directory (associated)"
                    }
                    icon={Layers}
                  />
                  <StatCard
                    label="Module catalog"
                    value={modulesBusy && modules.length === 0 ? "…" : modules.length}
                    hint="Rows from module directory for this org"
                    icon={Package}
                  />
                </div>

                <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
                  <div className="flex flex-col gap-4 border-b border-stone-100 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5">
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-stone-900">Modules</h2>
                      <p className="mt-0.5 text-xs text-stone-500">
                        Toggle which modules this workspace can use, then save. At
                        least one module must stay enabled.
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      {modulesDirty ? (
                        <Button
                          type="button"
                          size="sm"
                          className="w-full sm:w-auto"
                          disabled={modulesBusy}
                          onClick={onSaveModules}
                        >
                          {saveModulesMutation.isPending ? "Saving…" : "Save changes"}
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
                        disabled={modulesQuery.isFetching}
                        onClick={() => void modulesQuery.refetch()}
                      >
                        <RefreshCw
                          className={`size-3.5 ${modulesQuery.isFetching ? "animate-spin" : ""}`}
                          aria-hidden
                        />
                        Refresh
                      </Button>
                    </div>
                  </div>

                  {modulesQuery.isError ? (
                    <div className="px-5 py-8 text-center">
                      <p className="text-sm text-red-600">
                        {errMsg(modulesQuery.error)}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => void modulesQuery.refetch()}
                      >
                        Retry
                      </Button>
                    </div>
                  ) : modulesQuery.isLoading && modules.length === 0 ? (
                    <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <Skeleton key={i} className="h-24 w-full rounded-xl" />
                      ))}
                    </div>
                  ) : (
                    <>
                      {filteredModules.length === 0 ? (
                        <p className="px-5 py-10 text-center text-sm text-stone-500">
                          No modules match this filter.
                        </p>
                      ) : (
                        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                          {filteredModules.map((m) => (
                            <label
                              key={m.id}
                              className="flex cursor-pointer gap-3 rounded-xl border border-stone-200 bg-stone-50/50 p-3 transition-colors hover:bg-stone-50 has-disabled:cursor-not-allowed has-disabled:opacity-60"
                            >
                              <Checkbox
                                checked={effectiveModuleIds.has(m.id)}
                                disabled={modulesBusy}
                                onCheckedChange={() => toggleModule(m.id)}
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
                          Showing {filteredModules.length} of {modules.length}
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
            onOpenChange={(o) => !deleteOrgMutation.isPending && setRemoveOpen(o)}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this organization?</AlertDialogTitle>
                <AlertDialogDescription>
                  {org ? `“${org.name}” will be removed permanently.` : null}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleteOrgMutation.isPending}>
                  Cancel
                </AlertDialogCancel>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={deleteOrgMutation.isPending}
                  onClick={() => deleteOrgMutation.mutate()}
                >
                  {deleteOrgMutation.isPending ? "Deleting…" : "Delete"}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </div>
  );
}
