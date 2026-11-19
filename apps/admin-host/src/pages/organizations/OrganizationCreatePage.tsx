import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import {
  Button,
  Checkbox,
  Input,
  Label,
  showToast,
  Stepper,
  StepperContent,
  StepperItem,
  StepperNav,
  StepperPanel,
  StepperSeparator,
  StepperTrigger,
  Skeleton,
  Textarea,
} from "@repo/ui";
import { Building2, Check, Image as ImageIcon, Layers, Loader2, Trash2, Upload } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { organizationService } from "@/shared/services/organization.service";
import { organizationModuleService } from "@/shared/services/organization-module.service";
import type { RbacModuleDto } from "@/shared/types/rbac-module.types";
import { emitOrganizationsDirectoryChanged } from "@/lib/admin-organizations-changed";
import { uploadLilyImageFile } from "@/shared/api/lily-image-client";
import { LilyAuthenticatedFileImage } from "@/pages/billing/LilyAuthenticatedFileImage";
import {
  companyTaxIdFieldError,
  companyTaxIdForApi,
} from "@/lib/organization-company-tax-id";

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

const MODULE_PAGE_SIZE = 24;

export function OrganizationCreatePage() {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(1);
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
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [modules, setModules] = useState<RbacModuleDto[]>([]);
  const [modulesPage, setModulesPage] = useState(1);
  const [modulesTotalPages, setModulesTotalPages] = useState(1);
  const [modulesLoading, setModulesLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Record<number, true>>({});
  const [saving, setSaving] = useState(false);

  const selectedModuleIds = useMemo(
    () => Object.keys(selectedIds).map(Number),
    [selectedIds],
  );

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 400);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const loadModulesPage = useCallback(
    async (pageNum: number, mode: "replace" | "append") => {
      setModulesLoading(true);
      try {
        const { items, meta } = await organizationModuleService.pageModules({
          pageNumber: pageNum,
          pageSize: MODULE_PAGE_SIZE,
          sortBy: "name",
          sortOrder: "ASC",
          filter: debouncedSearch ? { name: debouncedSearch } : undefined,
        });
        setModules((prev) =>
          mode === "append" ? [...prev, ...items] : items,
        );
        setModulesPage(pageNum);
        const tp = meta?.totalPages ?? 1;
        setModulesTotalPages(Math.max(1, tp));
      } catch (e: unknown) {
        showToast.error({ title: errorMessage(e) });
      } finally {
        setModulesLoading(false);
      }
    },
    [debouncedSearch],
  );

  useEffect(() => {
    if (activeStep !== 2) return;
    void loadModulesPage(1, "replace");
  }, [activeStep, debouncedSearch, loadModulesPage]);

  const toggleModule = (id: number) => {
    setSelectedIds((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = true;
      return next;
    });
  };

  const goNextFromStep1 = () => {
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
    const taxErr = companyTaxIdFieldError(formCompanyTaxId);
    if (taxErr) {
      showToast.error({ title: taxErr });
      return;
    }
    setActiveStep(2);
  };

  const handleCancel = () => {
    if (saving) return;
    navigate("/organizations");
  };

  const submitCreate = async () => {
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
    const taxErr = companyTaxIdFieldError(formCompanyTaxId);
    if (taxErr) {
      showToast.error({ title: taxErr });
      return;
    }

    setSaving(true);
    try {
      const org = await organizationService.create({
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
        moduleIds: selectedModuleIds,
      });

      showToast.success({ title: "Organization created" });
      emitOrganizationsDirectoryChanged();
      navigate(`/organizations/${org.id}`, { replace: true });
    } catch (e: unknown) {
      showToast.error({ title: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  const canGoBackStep2 = activeStep === 2 && !saving;
  const hasMoreModules = modulesPage < modulesTotalPages;

  function stepDot(
    step: number,
    opts: { done: boolean; current: boolean },
  ) {
    const { done, current } = opts;
    if (done) {
      return (
        <span className="flex size-7 items-center justify-center rounded-full bg-emerald-600 text-white">
          <Check className="size-3.5" aria-hidden />
        </span>
      );
    }
    if (current) {
      return (
        <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold shadow-sm">
          {step}
        </span>
      );
    }
    return (
      <span className="flex size-7 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground text-xs font-medium">
        {step}
      </span>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Organizations", to: "/organizations" },
          { label: "New organization" },
        ]}
        title="New organization"
        description="Create the workspace and choose which modules to enable."
      />

      <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">
        <div className="min-h-0 max-h-[min(calc(100vh-12rem),56rem)] overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
          <Stepper
            className="w-full"
            value={activeStep}
            onValueChange={(v) => {
              if (v < activeStep && saving) return;
              if (v === 2 && activeStep === 1) {
                const name = formName.trim();
                if (!name) {
                  showToast.error({ title: "Name is required" });
                  return;
                }
                if (!formCode.trim()) {
                  showToast.error({ title: "Code is required" });
                  return;
                }
                const taxErr = companyTaxIdFieldError(formCompanyTaxId);
                if (taxErr) {
                  showToast.error({ title: taxErr });
                  return;
                }
              }
              setActiveStep(v);
            }}
            orientation="horizontal"
          >
            <StepperNav className="mb-8 w-full flex-wrap gap-2 sm:gap-0">
              <StepperItem step={1}>
                <StepperTrigger
                  type="button"
                  disabled={saving}
                  className="flex max-w-[110px] min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-center transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 disabled:opacity-50"
                >
                  <span className="inline-flex size-8 items-center justify-center">
                    {stepDot(1, {
                      done: activeStep > 1,
                      current: activeStep === 1,
                    })}
                  </span>
                  <span className="line-clamp-2 text-xs font-medium text-foreground">
                    Details
                  </span>
                </StepperTrigger>
                <StepperSeparator className="mx-1 hidden min-w-6 flex-1 bg-border sm:flex" />
              </StepperItem>
              <StepperItem step={2}>
                <StepperTrigger
                  type="button"
                  disabled={saving}
                  className="flex max-w-[110px] min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-center transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 disabled:opacity-50"
                >
                  <span className="inline-flex size-8 items-center justify-center">
                    {stepDot(2, {
                      done: false,
                      current: activeStep === 2,
                    })}
                  </span>
                  <span className="line-clamp-2 text-xs font-medium text-foreground">
                    Modules
                  </span>
                </StepperTrigger>
              </StepperItem>
            </StepperNav>

            <StepperPanel>
              <StepperContent value={1} className="space-y-5">
                <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-4">
                  <Building2
                    className="mt-0.5 size-5 shrink-0 text-primary"
                    aria-hidden
                  />
                  <p className="text-sm text-muted-foreground">
                    This name and code appear in the org switcher and API
                    context.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-create-name">Name</Label>
                  <Input
                    id="org-create-name"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    autoComplete="organization"
                    className="h-11"
                    disabled={saving}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-create-code">Code</Label>
                  <p className="text-xs text-muted-foreground">
                    Required by the API (unique workspace identifier).
                  </p>
                  <Input
                    id="org-create-code"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    autoComplete="off"
                    className="h-11"
                    disabled={saving}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-create-tax-id">Company tax ID</Label>
                  <p className="text-xs text-muted-foreground">
                    Optional. When set, must be exactly 13 digits (e.g. Thai corporate tax ID).
                  </p>
                  <Input
                    id="org-create-tax-id"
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
                    disabled={saving}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-create-address">Registered address</Label>
                  <Textarea
                    id="org-create-address"
                    value={formRegisteredAddress}
                    onChange={(e) => setFormRegisteredAddress(e.target.value)}
                    rows={3}
                    className="min-h-0 resize-y"
                    disabled={saving}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="org-create-phone">Contact phone</Label>
                    <Input
                      id="org-create-phone"
                      type="tel"
                      value={formContactPhone}
                      onChange={(e) => setFormContactPhone(e.target.value)}
                      autoComplete="tel"
                      className="h-11"
                      disabled={saving}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="org-create-email">Contact email</Label>
                    <Input
                      id="org-create-email"
                      type="email"
                      value={formContactEmail}
                      onChange={(e) => setFormContactEmail(e.target.value)}
                      autoComplete="email"
                      className="h-11"
                      disabled={saving}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Company logo</Label>
                  <p className="text-xs text-muted-foreground">
                    Upload your organization's logo. This will automatically prefill across all invoices and receipts.
                  </p>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={saving || uploadingLogo}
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
                    <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
                      <div className="relative flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-white p-2">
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
                            disabled={saving || uploadingLogo}
                            onClick={() => logoInputRef.current?.click()}
                          >
                            <Upload className="mr-1.5 size-3.5" />
                            Change logo
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={saving || uploadingLogo}
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() => setFormLogoUrl("")}
                          >
                            <Trash2 className="mr-1.5 size-3.5" />
                            Remove
                          </Button>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          Logo ready to be saved with organization
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => !uploadingLogo && !saving && logoInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          logoInputRef.current?.click();
                        }
                      }}
                      className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/20 p-6 text-center transition-colors hover:border-primary/50 hover:bg-muted/40"
                    >
                      {uploadingLogo ? (
                        <>
                          <Loader2 className="size-8 animate-spin text-primary" />
                          <p className="text-sm font-medium text-foreground">Uploading logo…</p>
                        </>
                      ) : (
                        <>
                          <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <ImageIcon className="size-5" />
                          </div>
                          <p className="text-sm font-medium text-foreground">
                            Click to upload organization logo
                          </p>
                          <p className="text-xs text-muted-foreground">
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
                    Default stamp on invoices and receipts.
                  </p>
                  <input
                    ref={stampInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={saving || uploadingStamp}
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
                    <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
                      <div className="relative flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-white p-2">
                        <LilyAuthenticatedFileImage
                          source={formStampImageUrl}
                          alt="Organization stamp"
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={saving || uploadingStamp}
                          onClick={() => stampInputRef.current?.click()}
                        >
                          <Upload className="mr-1.5 size-3.5" />
                          Change stamp
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={saving || uploadingStamp}
                          className="text-destructive hover:bg-destructive/10"
                          onClick={() => setFormStampImageUrl("")}
                        >
                          <Trash2 className="mr-1.5 size-3.5" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => !uploadingStamp && !saving && stampInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          stampInputRef.current?.click();
                        }
                      }}
                      className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/20 p-6 text-center transition-colors hover:border-primary/50 hover:bg-muted/40"
                    >
                      {uploadingStamp ? (
                        <>
                          <Loader2 className="size-8 animate-spin text-primary" />
                          <p className="text-sm font-medium text-foreground">Uploading stamp…</p>
                        </>
                      ) : (
                        <>
                          <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <ImageIcon className="size-5" />
                          </div>
                          <p className="text-sm font-medium text-foreground">
                            Click to upload organization stamp
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="org-create-signatory-th">In the name of (Thai)</Label>
                  <Input
                    id="org-create-signatory-th"
                    value={formSignatoryName}
                    onChange={(e) => setFormSignatoryName(e.target.value)}
                    placeholder="ในนามของบริษัท ซีนิคฮับ จำกัด"
                    className="h-11"
                    disabled={saving}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-create-signatory-en">In the name of (English)</Label>
                  <Input
                    id="org-create-signatory-en"
                    value={formSignatoryNameEn}
                    onChange={(e) => setFormSignatoryNameEn(e.target.value)}
                    placeholder="In the name of Zenichub Co., Ltd"
                    className="h-11"
                    disabled={saving}
                  />
                </div>
              </StepperContent>

              <StepperContent value={2} className="space-y-4">
                <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-4">
                  <Layers
                    className="mt-0.5 size-5 shrink-0 text-primary"
                    aria-hidden
                  />
                  <p className="text-sm text-muted-foreground">
                    Search and select modules to enable for this organization.
                    You can load more pages from the directory.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-module-search">Filter by name</Label>
                  <Input
                    id="org-module-search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Type to search…"
                    autoComplete="off"
                    className="h-11"
                    disabled={saving}
                  />
                </div>
                <div className="rounded-xl border border-border">
                  <ul
                    className="max-h-[min(36vh,260px)] divide-y divide-border overflow-y-auto"
                    role="list"
                  >
                    {modulesLoading && modules.length === 0 ? (
                      <>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <li key={i} className="flex items-center gap-3 px-4 py-3">
                            <Skeleton className="size-4 rounded-[4px]" />
                            <div className="min-w-0 flex-1 space-y-2">
                              <Skeleton className="h-4 w-3/5" />
                              <Skeleton className="h-3 w-full max-w-sm" />
                            </div>
                          </li>
                        ))}
                      </>
                    ) : modules.length === 0 ? (
                      <li className="px-4 py-8 text-center text-sm text-muted-foreground">
                        No modules match this filter.
                      </li>
                    ) : (
                      modules.map((m) => (
                        <li key={m.id}>
                          <label className="flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/40 has-disabled:cursor-not-allowed has-disabled:opacity-60">
                            <Checkbox
                              checked={Boolean(selectedIds[m.id])}
                              disabled={saving}
                              onCheckedChange={() => toggleModule(m.id)}
                              className="mt-0.5"
                              aria-labelledby={`mod-label-${m.id}`}
                            />
                            <span className="min-w-0 flex-1">
                              <span
                                id={`mod-label-${m.id}`}
                                className="font-medium text-foreground"
                              >
                                {m.name}
                              </span>
                              {m.description?.trim() ? (
                                <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">
                                  {m.description}
                                </span>
                              ) : null}
                            </span>
                          </label>
                        </li>
                      ))
                    )}
                  </ul>
                  {hasMoreModules ? (
                    <div className="border-t border-border p-3">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full"
                        disabled={modulesLoading || saving}
                        onClick={() =>
                          void loadModulesPage(modulesPage + 1, "append")
                        }
                      >
                        {modulesLoading ? (
                          <>
                            <Loader2
                              className="size-4 animate-spin"
                              aria-hidden
                            />
                            Loading…
                          </>
                        ) : (
                          "Load more"
                        )}
                      </Button>
                    </div>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground">
                  {selectedModuleIds.length} module
                  {selectedModuleIds.length === 1 ? "" : "s"} selected
                </p>
              </StepperContent>
            </StepperPanel>
          </Stepper>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-border bg-card px-5 py-4 sm:flex-row sm:justify-between sm:px-8">
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            {activeStep === 2 ? (
              <Button
                type="button"
                variant="outline"
                disabled={!canGoBackStep2}
                className="w-full sm:w-auto"
                onClick={() => setActiveStep(1)}
              >
                Back
              </Button>
            ) : null}
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              className="w-full sm:w-auto"
              onClick={handleCancel}
            >
              Cancel
            </Button>
            {activeStep === 1 ? (
              <Button
                type="button"
                className="w-full sm:w-auto"
                disabled={saving}
                onClick={goNextFromStep1}
              >
                Next
              </Button>
            ) : (
              <Button
                type="button"
                className="w-full sm:w-auto"
                disabled={saving}
                onClick={() => void submitCreate()}
              >
                {saving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                    Creating…
                  </>
                ) : (
                  "Create organization"
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
