import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AxiosError } from "axios";
import {
  Button,
  Checkbox,
  cn,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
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
} from "@repo/ui";
import { Building2, Check, Layers, Loader2 } from "lucide-react";
import { organizationService } from "@/shared/services/organization.service";
import { organizationModuleService } from "@/shared/services/organization-module.service";
import type { RbacModuleDto } from "@/shared/types/rbac-module.types";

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

type OrganizationCreateDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
};

export function OrganizationCreateDialog({
  open,
  onOpenChange,
  onCreated,
}: OrganizationCreateDialogProps) {
  const [activeStep, setActiveStep] = useState(1);
  const [formName, setFormName] = useState("");
  const [formCode, setFormCode] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [modules, setModules] = useState<RbacModuleDto[]>([]);
  const [modulesPage, setModulesPage] = useState(1);
  const [modulesTotalPages, setModulesTotalPages] = useState(1);
  const [modulesLoading, setModulesLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Record<number, true>>({});
  const [saving, setSaving] = useState(false);
  /** Set after org create succeeds; if module POST fails, Finish retries modules only. */
  const [createdOrgId, setCreatedOrgId] = useState<number | null>(null);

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

  useEffect(() => {
    if (!open) {
      setActiveStep(1);
      setFormName("");
      setFormCode("");
      setSearchInput("");
      setDebouncedSearch("");
      setModules([]);
      setModulesPage(1);
      setModulesTotalPages(1);
      setSelectedIds({});
      setCreatedOrgId(null);
    }
  }, [open]);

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
    if (!open || activeStep !== 2) return;
    void loadModulesPage(1, "replace");
  }, [open, activeStep, debouncedSearch, loadModulesPage]);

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
    setActiveStep(2);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next && saving) return;
    onOpenChange(next);
  };

  const handleFinish = async () => {
    const name = formName.trim();
    if (!name) {
      showToast.error({ title: "Name is required" });
      return;
    }
    const code = formCode.trim() || undefined;
    const moduleIds = selectedModuleIds;

    const retryingModulesOnly = createdOrgId != null;

    setSaving(true);
    try {
      let orgId = createdOrgId;
      if (orgId == null) {
        const org = await organizationService.create({ name, code });
        orgId = org.id;
        setCreatedOrgId(orgId);
      }

      if (moduleIds.length > 0) {
        await organizationModuleService.createOrganizationModules(
          orgId,
          moduleIds,
        );
      }

      if (retryingModulesOnly) {
        if (moduleIds.length > 0) {
          showToast.success({ title: "Module access saved" });
        } else {
          showToast.info({
            title: "No modules assigned",
            description:
              "You can assign modules later from organization settings when that is available.",
          });
        }
      } else {
        showToast.success({ title: "Organization created" });
        if (moduleIds.length === 0) {
          showToast.info({
            title: "No modules assigned",
            description:
              "You can assign modules later from organization settings when that is available.",
          });
        }
      }
      onCreated();
      onOpenChange(false);
    } catch (e: unknown) {
      showToast.error({ title: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  const stepperLocked = createdOrgId != null;
  const canGoBack = activeStep === 2 && !stepperLocked && !saving;
  const hasMoreModules = modulesPage < modulesTotalPages;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPortal>
        <DialogOverlay className="bg-black/60 backdrop-blur-sm" />
        <DialogContent className="max-h-[min(90vh,720px)] gap-0 overflow-hidden border-border p-0 sm:max-w-lg">
        <DialogHeader className="space-y-1 border-b border-border px-6 py-5 text-left">
          <DialogTitle className="text-foreground">New organization</DialogTitle>
          <DialogDescription>
            Create a workspace and choose which product modules it may use.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <Stepper
            className="w-full"
            value={activeStep}
            onValueChange={(v) => {
              if (stepperLocked) return;
              if (v === 2 && activeStep === 1) {
                const name = formName.trim();
                if (!name) {
                  showToast.error({ title: "Name is required" });
                  return;
                }
              }
              setActiveStep(v);
            }}
            orientation="horizontal"
          >
            <StepperNav className="mb-8 w-full gap-0">
              <StepperItem step={1}>
                <StepperTrigger
                  type="button"
                  disabled={stepperLocked || saving}
                  className="flex max-w-[140px] min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-center transition-colors hover:bg-muted/60 focus-visible:bg-muted/60"
                >
                  <span className="inline-flex size-8 items-center justify-center">
                    {activeStep > 1 ? (
                      <span className="flex size-7 items-center justify-center rounded-full bg-emerald-600 text-white">
                        <Check className="size-3.5" aria-hidden />
                      </span>
                    ) : activeStep === 1 ? (
                      <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold shadow-sm">
                        1
                      </span>
                    ) : (
                      <span className="flex size-7 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground text-xs font-medium">
                        1
                      </span>
                    )}
                  </span>
                  <span className="line-clamp-2 text-xs font-medium text-foreground">
                    Details
                  </span>
                </StepperTrigger>
                <StepperSeparator className="mx-1 flex-1 bg-border" />
              </StepperItem>
              <StepperItem step={2}>
                <StepperTrigger
                  type="button"
                  disabled={stepperLocked || saving}
                  className="flex max-w-[140px] min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-center transition-colors hover:bg-muted/60 focus-visible:bg-muted/60"
                >
                  <span className="inline-flex size-8 items-center justify-center">
                    <span
                      className={cn(
                        "flex size-7 items-center justify-center rounded-full text-xs font-semibold shadow-sm",
                        activeStep === 2
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-muted text-muted-foreground font-medium",
                      )}
                    >
                      2
                    </span>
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
                  <Label htmlFor="org-create-code">Code (optional)</Label>
                  <Input
                    id="org-create-code"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    autoComplete="off"
                    className="h-11"
                    disabled={saving}
                  />
                </div>
              </StepperContent>

              <StepperContent value={2} className="space-y-4">
                {createdOrgId != null ? (
                  <div
                    className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-950 dark:text-amber-100"
                    role="status"
                  >
                    The organization was created, but saving module access may
                    have failed. Adjust your selection and use{" "}
                    <span className="font-medium">Create organization</span>{" "}
                    to retry module assignment only.
                  </div>
                ) : null}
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
                    className="max-h-[min(40vh,280px)] divide-y divide-border overflow-y-auto"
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

        <DialogFooter className="flex-col-reverse gap-2 border-t border-border px-6 py-4 sm:flex-row sm:justify-between">
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            {activeStep === 2 ? (
              <Button
                type="button"
                variant="outline"
                disabled={!canGoBack}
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
              onClick={() => handleOpenChange(false)}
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
                onClick={() => void handleFinish()}
              >
                {saving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                    Saving…
                  </>
                ) : (
                  "Create organization"
                )}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}
