import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  Button,
  ErrorState,
  Input,
  Label,
  showToast,
  Skeleton,
  Textarea,
} from "@repo/ui";
import { Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { organizationService } from "@/shared/services/organization.service";
import { emitOrganizationsDirectoryChanged } from "@/lib/admin-organizations-changed";
import { uploadLilyImageFile } from "@/shared/api/lily-image-client";
import { LilyAuthenticatedFileImage } from "@/pages/billing/LilyAuthenticatedFileImage";
import {
  companyTaxIdDigitsOnly,
  companyTaxIdFieldError,
  companyTaxIdForApi,
} from "@/lib/organization-company-tax-id";
import {
  orgSettingsErrorMessage,
  orgSettingsQueryKey,
  parseCurrentOrganizationId,
} from "./org-settings-helpers";
import { SettingsPanel, SettingsRow, SettingsShell } from "./settings-ui";

function ImagePicker({
  label,
  value,
  disabled,
  onPick,
  onClear,
  folder,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onPick: (url: string) => void;
  onClear: () => void;
  folder: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const busy = disabled || uploading;

  return (
    <div className="flex flex-wrap items-center gap-4">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        disabled={busy}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setUploading(true);
          try {
            const url = await uploadLilyImageFile(file, folder);
            onPick(url);
            showToast.success({ title: `${label} uploaded` });
          } catch (err) {
            showToast.error({
              title: `Failed to upload ${label.toLowerCase()}`,
              description: err instanceof Error ? err.message : undefined,
            });
          } finally {
            setUploading(false);
            if (inputRef.current) inputRef.current.value = "";
          }
        }}
      />
      <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40">
        {uploading ? (
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        ) : value ? (
          <LilyAuthenticatedFileImage
            source={value}
            alt={label}
            className="flex size-full items-center justify-center p-2"
            imgClassName="max-h-full max-w-full object-contain"
            minHeightClass="min-h-0"
          />
        ) : (
          <ImageIcon className="size-5 text-muted-foreground" aria-hidden />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <Upload className="mr-1.5 size-3.5" />
          {value ? "Replace" : "Upload"}
        </Button>
        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            className="text-destructive hover:bg-destructive/10"
            onClick={onClear}
          >
            <Trash2 className="mr-1.5 size-3.5" />
            Remove
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function OrganizationSettingsEditPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const orgId = parseCurrentOrganizationId();

  const [formName, setFormName] = useState("");
  const [formCompanyTaxId, setFormCompanyTaxId] = useState("");
  const [formRegisteredAddress, setFormRegisteredAddress] = useState("");
  const [formContactPhone, setFormContactPhone] = useState("");
  const [formContactEmail, setFormContactEmail] = useState("");
  const [formLogoUrl, setFormLogoUrl] = useState("");
  const [formStampImageUrl, setFormStampImageUrl] = useState("");
  const [formSignatoryName, setFormSignatoryName] = useState("");
  const [formSignatoryNameEn, setFormSignatoryNameEn] = useState("");

  const query = useQuery({
    queryKey: orgId != null ? orgSettingsQueryKey(orgId) : ["organization-settings", "none"],
    queryFn: () => organizationService.getById(orgId!),
    enabled: orgId != null,
  });

  const org = query.data ?? null;

  useEffect(() => {
    if (!org) return;
    setFormName(org.name);
    setFormCompanyTaxId(companyTaxIdDigitsOnly(org.companyTaxId));
    setFormRegisteredAddress(org.registeredAddress?.trim() ?? "");
    setFormContactPhone(org.contactPhone?.trim() ?? "");
    setFormContactEmail(org.contactEmail?.trim() ?? "");
    setFormLogoUrl(org.logoUrl?.trim() ?? "");
    setFormStampImageUrl(org.stampImageUrl?.trim() ?? "");
    setFormSignatoryName(org.signatoryName?.trim() ?? "");
    setFormSignatoryNameEn(org.signatoryNameEn?.trim() ?? "");
  }, [org]);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (orgId == null || !org) throw new Error("No organization selected");
      const name = formName.trim();
      if (!name) throw new Error("Name is required");
      const taxErr = companyTaxIdFieldError(formCompanyTaxId);
      if (taxErr) throw new Error(taxErr);
      const code = org.code?.trim();
      if (!code) throw new Error("Organization code is missing");
      return organizationService.update(orgId, {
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
    },
    onSuccess: (updated) => {
      if (orgId != null) {
        queryClient.setQueryData(orgSettingsQueryKey(orgId), updated);
        queryClient.setQueryData(["admin-organization", orgId], updated);
      }
      emitOrganizationsDirectoryChanged();
      showToast.success({ title: "Settings saved" });
      navigate("/organization-settings");
    },
    onError: (e) => showToast.error({ title: orgSettingsErrorMessage(e) }),
  });

  const busy = saveMutation.isPending;

  if (orgId == null) {
    return (
      <SettingsShell>
        <PageHeader title="Edit settings" />
        <ErrorState
          variant="muted"
          title="No organization selected"
          description="Choose an organization in the sidebar switcher, then open settings again."
        />
      </SettingsShell>
    );
  }

  return (
    <SettingsShell className="pb-20">
      <PageHeader
        title="Edit settings"
        description={org?.code?.trim() ? org.code.trim() : "Update this workspace."}
      />

      {query.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      ) : query.isError || !org ? (
        <ErrorState
          variant="muted"
          title="Could not load organization settings"
          description={orgSettingsErrorMessage(query.error)}
        >
          <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </ErrorState>
      ) : (
        <form
          className="space-y-8"
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
        >
          <SettingsPanel
            title="General"
            description="Legal name, tax ID, and how customers reach this organization."
          >
            <SettingsRow title="Name" description="Shown on invoices as the seller.">
              <Input
                id="org-settings-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="h-10 max-w-md"
                autoComplete="organization"
                disabled={busy}
              />
            </SettingsRow>
            <SettingsRow title="Code" description="Internal workspace identifier. Not editable here.">
              <Input value={org.code ?? ""} className="h-10 max-w-md" disabled readOnly />
            </SettingsRow>
            <SettingsRow
              title="Company tax ID"
              description="Optional. When set, use exactly 13 digits."
            >
              <Input
                id="org-settings-tax-id"
                inputMode="numeric"
                autoComplete="off"
                placeholder="13 digits"
                maxLength={13}
                value={formCompanyTaxId}
                onChange={(e) =>
                  setFormCompanyTaxId(e.target.value.replace(/\D/g, "").slice(0, 13))
                }
                className="h-10 max-w-md"
                disabled={busy}
              />
            </SettingsRow>
            <SettingsRow title="Registered address">
              <Textarea
                id="org-settings-address"
                value={formRegisteredAddress}
                onChange={(e) => setFormRegisteredAddress(e.target.value)}
                rows={3}
                className="min-h-0 max-w-xl resize-y"
                disabled={busy}
              />
            </SettingsRow>
            <SettingsRow title="Contact">
              <div className="grid max-w-xl gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="org-settings-phone" className="text-xs text-muted-foreground">
                    Phone
                  </Label>
                  <Input
                    id="org-settings-phone"
                    type="tel"
                    value={formContactPhone}
                    onChange={(e) => setFormContactPhone(e.target.value)}
                    className="h-10"
                    autoComplete="tel"
                    disabled={busy}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="org-settings-email" className="text-xs text-muted-foreground">
                    Email
                  </Label>
                  <Input
                    id="org-settings-email"
                    type="email"
                    value={formContactEmail}
                    onChange={(e) => setFormContactEmail(e.target.value)}
                    className="h-10"
                    autoComplete="email"
                    disabled={busy}
                  />
                </div>
              </div>
            </SettingsRow>
          </SettingsPanel>

          <SettingsPanel
            title="Branding"
            description="Logo, stamp, and signatory lines copied onto new invoices."
          >
            <SettingsRow title="Logo" description="Appears in the invoice header.">
              <ImagePicker
                label="Company logo"
                value={formLogoUrl}
                disabled={busy}
                folder="organization/logo"
                onPick={setFormLogoUrl}
                onClear={() => setFormLogoUrl("")}
              />
            </SettingsRow>
            <SettingsRow title="Stamp" description="Default company stamp on invoices and receipts.">
              <ImagePicker
                label="Company stamp"
                value={formStampImageUrl}
                disabled={busy}
                folder="organization/stamp"
                onPick={setFormStampImageUrl}
                onClear={() => setFormStampImageUrl("")}
              />
            </SettingsRow>
            <SettingsRow
              title="In the name of"
              description="Printed above the stamp, not the company name."
            >
              <div className="grid max-w-xl gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="org-settings-signatory-th" className="text-xs text-muted-foreground">
                    Thai
                  </Label>
                  <Input
                    id="org-settings-signatory-th"
                    value={formSignatoryName}
                    onChange={(e) => setFormSignatoryName(e.target.value)}
                    className="h-10"
                    disabled={busy}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="org-settings-signatory-en" className="text-xs text-muted-foreground">
                    English
                  </Label>
                  <Input
                    id="org-settings-signatory-en"
                    value={formSignatoryNameEn}
                    onChange={(e) => setFormSignatoryNameEn(e.target.value)}
                    className="h-10"
                    disabled={busy}
                  />
                </div>
              </div>
            </SettingsRow>
          </SettingsPanel>

          <div className="sticky bottom-0 z-10 -mx-6 flex items-center justify-end gap-2 border-t border-border bg-background/90 px-6 py-3 backdrop-blur">
            <Button type="button" variant="outline" disabled={busy} asChild>
              <Link to="/organization-settings">Cancel</Link>
            </Button>
            <Button type="submit" disabled={busy}>
              {saveMutation.isPending ? (
                <>
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  Saving
                </>
              ) : (
                "Save changes"
              )}
            </Button>
          </div>
        </form>
      )}
    </SettingsShell>
  );
}
