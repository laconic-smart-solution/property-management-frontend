import { Button } from "@repo/ui";
import { useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@service-offer/components/PageHeader";
import { ServiceOfferForm } from "@service-offer/features/service-offer/components/ServiceOfferForm";
import { useSvoServiceOffer } from "@service-offer/shared/queries/svo-service-offer.query";

export function ServiceOfferEditPage() {
  const { serviceId } = useParams<{ serviceId: string }>();
  const navigate = useNavigate();
  const { data: service, isLoading, isError, refetch } = useSvoServiceOffer(serviceId);

  if (isLoading) {
    return (
      <div className="p-6">
        <p className="text-sm text-muted-foreground">Loading service…</p>
      </div>
    );
  }

  if (isError || !service) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 p-6">
        <p className="text-sm text-destructive">We couldn’t find that service, or it may have been removed.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 pb-16 sm:p-6">
      <PageHeader
        title="Edit service"
        description={service.serviceName}
      />
      <ServiceOfferForm
        mode="edit"
        service={service}
        onCancel={() => navigate("..", { relative: "path" })}
        onSuccess={() => navigate("..", { relative: "path", replace: true })}
      />
    </div>
  );
}
