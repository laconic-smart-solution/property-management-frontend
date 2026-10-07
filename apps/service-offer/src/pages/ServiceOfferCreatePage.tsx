import { useNavigate } from "react-router-dom";
import { PageHeader } from "@service-offer/components/PageHeader";
import { ServiceOfferForm } from "@service-offer/features/service-offer/components/ServiceOfferForm";

export function ServiceOfferCreatePage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 pb-16 sm:p-6">
      <PageHeader
        title="Add service"
        description="Create a new service and set how it is billed. Optionally import fields from a PDF or DOCX, or add an agreement template later."
      />
      <ServiceOfferForm
        mode="create"
        service={null}
        onCancel={() => navigate("..", { relative: "path" })}
        onSuccess={() => navigate("..", { relative: "path", replace: true })}
      />
    </div>
  );
}
