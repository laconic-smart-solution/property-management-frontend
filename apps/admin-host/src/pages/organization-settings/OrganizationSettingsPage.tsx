import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button, ErrorState, Skeleton } from "@repo/ui";
import { Building2, Pencil } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { organizationService } from "@/shared/services/organization.service";
import { LilyAuthenticatedFileImage } from "@/pages/billing/LilyAuthenticatedFileImage";
import {
  orgSettingsErrorMessage,
  orgSettingsQueryKey,
  parseCurrentOrganizationId,
} from "./org-settings-helpers";
import {
  SettingsPanel,
  SettingsRow,
  SettingsShell,
  SettingsValue,
} from "./settings-ui";

function dash(value: string | null | undefined): string {
  const t = value?.trim();
  return t ? t : "—";
}

function BrandThumb({
  source,
  alt,
  empty,
}: {
  source?: string | null;
  alt: string;
  empty: string;
}) {
  const url = source?.trim();
  return (
    <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40">
      {url ? (
        <LilyAuthenticatedFileImage
          source={url}
          alt={alt}
          className="flex size-full items-center justify-center p-2"
          imgClassName="max-h-full max-w-full object-contain"
          minHeightClass="min-h-0"
        />
      ) : (
        <span className="px-2 text-center text-xs text-muted-foreground">{empty}</span>
      )}
    </div>
  );
}

export function OrganizationSettingsPage() {
  const orgId = parseCurrentOrganizationId();

  const query = useQuery({
    queryKey: orgId != null ? orgSettingsQueryKey(orgId) : ["organization-settings", "none"],
    queryFn: () => organizationService.getById(orgId!),
    enabled: orgId != null,
  });

  if (orgId == null) {
    return (
      <SettingsShell>
        <PageHeader title="Settings" description="Organization" />
        <ErrorState
          variant="muted"
          title="No organization selected"
          description="Choose an organization in the sidebar switcher, then open settings again."
        />
      </SettingsShell>
    );
  }

  const org = query.data;

  return (
    <SettingsShell>
      <PageHeader
        title="Settings"
        description="Workspace profile used on invoices and receipts."
        actions={
          org ? (
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link to="/organization-settings/edit">
                <Pencil className="size-3.5" />
                Edit
              </Link>
            </Button>
          ) : null
        }
      />

      {query.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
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
        <>
          <div className="flex items-center gap-4 rounded-xl border border-border bg-card px-5 py-4 sm:px-6">
            <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/50">
              {org.logoUrl?.trim() ? (
                <LilyAuthenticatedFileImage
                  source={org.logoUrl}
                  alt=""
                  className="flex size-full items-center justify-center p-1.5"
                  imgClassName="max-h-full max-w-full object-contain"
                  minHeightClass="min-h-0"
                />
              ) : (
                <Building2 className="size-6 text-muted-foreground" aria-hidden />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-foreground">{org.name}</p>
              <p className="truncate text-sm text-muted-foreground">
                {org.code?.trim() || "No workspace code"}
              </p>
            </div>
          </div>

          <SettingsPanel
            title="General"
            description="Legal name, tax ID, and how customers reach this organization."
          >
            <SettingsRow title="Name" description="Shown on invoices as the seller.">
              <SettingsValue>{dash(org.name)}</SettingsValue>
            </SettingsRow>
            <SettingsRow title="Code" description="Internal workspace identifier. Not editable here.">
              <SettingsValue muted={!org.code?.trim()}>{dash(org.code)}</SettingsValue>
            </SettingsRow>
            <SettingsRow title="Company tax ID" description="13-digit corporate tax ID when registered in Thailand.">
              <SettingsValue muted={!org.companyTaxId?.trim()}>
                {dash(org.companyTaxId)}
              </SettingsValue>
            </SettingsRow>
            <SettingsRow title="Registered address">
              <SettingsValue muted={!org.registeredAddress?.trim()}>
                {dash(org.registeredAddress)}
              </SettingsValue>
            </SettingsRow>
            <SettingsRow title="Contact">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <SettingsValue muted={!org.contactPhone?.trim()}>
                    {dash(org.contactPhone)}
                  </SettingsValue>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <SettingsValue muted={!org.contactEmail?.trim()}>
                    {dash(org.contactEmail)}
                  </SettingsValue>
                </div>
              </div>
            </SettingsRow>
          </SettingsPanel>

          <SettingsPanel
            title="Branding"
            description="Logo, stamp, and signatory lines copied onto new invoices."
          >
            <SettingsRow title="Logo" description="Appears in the invoice header.">
              <BrandThumb source={org.logoUrl} alt="Organization logo" empty="No logo" />
            </SettingsRow>
            <SettingsRow title="Stamp" description="Default company stamp on invoices and receipts.">
              <BrandThumb source={org.stampImageUrl} alt="Organization stamp" empty="No stamp" />
            </SettingsRow>
            <SettingsRow title="In the name of" description="Printed above the stamp, not the company name.">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Thai</p>
                  <SettingsValue muted={!org.signatoryName?.trim()}>
                    {dash(org.signatoryName)}
                  </SettingsValue>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">English</p>
                  <SettingsValue muted={!org.signatoryNameEn?.trim()}>
                    {dash(org.signatoryNameEn)}
                  </SettingsValue>
                </div>
              </div>
            </SettingsRow>
          </SettingsPanel>
        </>
      )}
    </SettingsShell>
  );
}
