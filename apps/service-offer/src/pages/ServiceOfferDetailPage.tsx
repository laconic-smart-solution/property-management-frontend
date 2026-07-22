import { getAccessToken, readSessionFromCookies } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { DocumentManager } from "@repo/document-manager";
import { Button, ConfirmAlertModal, ErrorState } from "@repo/ui";
import { Pencil, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@service-offer/components/PageHeader";
import { COMPANY_SERVICES_MODULE_LABEL } from "@service-offer/lib/company-services-label";
import { ServiceOfferDetailContent } from "@service-offer/features/service-offer/components/ServiceOfferDetailContent";
import { useSvoDeleteServiceOffer, useSvoServiceOffer } from "@service-offer/shared/queries/svo-service-offer.query";

function parseServiceOfferId(param: string | undefined): number | undefined {
  if (param == null || param === "") return undefined;
  const n = Number(param);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return n;
}

/** Standalone detail route (deep links / bookmarks). List actions use dialogs instead. */
export function ServiceOfferDetailPage() {
  const navigate = useNavigate();
  const { serviceId: serviceIdParam } = useParams<{ serviceId: string }>();
  const numericId = parseServiceOfferId(serviceIdParam);
  const serviceId = numericId != null ? String(numericId) : undefined;

  const { data: service, isLoading, isError, refetch } = useSvoServiceOffer(serviceId);
  const deleteMut = useSvoDeleteServiceOffer();
  const [pendingDelete, setPendingDelete] = useState(false);

  const documentUploadedBy = useMemo(() => {
    const u = readSessionFromCookies()?.user;
    return u?.name?.trim() || u?.email?.trim() || "";
  }, []);

  if (numericId === undefined) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <ErrorState
          variant="muted"
          title="Invalid service id"
          description="Check the URL or return to the service list."
        >
          <Link
            to="/service-offer"
            className="text-sm font-medium text-primary hover:underline"
          >
            Back to services
          </Link>
        </ErrorState>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <p className="text-sm text-muted-foreground">Loading service…</p>
      </div>
    );
  }

  if (isError || !service) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <ErrorState
          title="Could not load service"
          description="It may have been removed or the link is outdated."
          onRetry={() => void refetch()}
        >
          <Link
            to="/service-offer"
            className="text-sm font-medium text-primary hover:underline"
          >
            Back to services
          </Link>
        </ErrorState>
      </div>
    );
  }

  const active = service.status === "ACTIVE";

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 pb-10 sm:p-6 lg:p-8">
      <PageHeader
        breadcrumbs={[
          { label: COMPANY_SERVICES_MODULE_LABEL, to: "/service-offer" },
          { label: service.serviceName },
        ]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {service.serviceName}
            <span
              className={
                active
                  ? "inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-900"
                  : "inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
              }
            >
              {service.status}
            </span>
          </span>
        }
        description={
          <span className="font-mono text-xs text-muted-foreground">{service.serviceCode}</span>
        }
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => navigate("edit", { relative: "path" })}
            >
              <Pencil className="size-4" />
              Edit
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="gap-2"
              onClick={() => setPendingDelete(true)}
            >
              <Trash2 className="size-4" />
              Delete
            </Button>
          </>
        }
      />

      <div className="space-y-6">
        <ServiceOfferDetailContent service={service} />

        <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
          <DocumentManager
            entityType="SERVICE_OFFER"
            entityId={numericId}
            title="Service documents"
            uploadedBy={documentUploadedBy}
            prtyApiOrigin={appEnv.prtyApiOrigin}
            getAccessToken={() => getAccessToken() ?? undefined}
            paginationPageParam="svoDocPage"
            paginationPageSizeParam="svoDocPageSize"
          />
        </div>
      </div>

      <ConfirmAlertModal
        open={pendingDelete}
        onOpenChange={setPendingDelete}
        title="Delete this service?"
        description={`“${service.serviceName}” will be soft-deleted in the system.`}
        destructive
        confirmLabel="Delete"
        pending={deleteMut.isPending}
        onConfirm={async () => {
          await deleteMut.mutateAsync(service.id);
          void navigate("/service-offer", { replace: true });
        }}
      />
    </div>
  );
}
