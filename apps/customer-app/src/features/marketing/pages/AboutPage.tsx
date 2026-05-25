import { MarketingDocument } from "@customer-app/features/marketing/components/MarketingDocument";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
import { customerOrganizationDisplayName } from "@customer-app/shared/lib/customer-org-brand";

export function AboutPage() {
  const { organization, organizationCode } = useCustomerOrganization();
  const brand = customerOrganizationDisplayName(organization, organizationCode);

  return (
    <MarketingDocument title="About us">
      <p>
        {brand} helps tenants book and manage workspace — from hot desks and meeting rooms
        to private offices — in one place. We work with operators who run the buildings; our job
        is to make the day-to-day experience simple, transparent, and calm.
      </p>
      <p>
        This customer application is part of a broader property-management platform. What you
        see here is the slice that matters to members: exploring availability, bookings, leases,
        maintenance, and messaging — without the back-office complexity.
      </p>
      <p className="text-stone-500">
        Demo environments may use sample data. Production deployments are configured by your
        operator.
      </p>
    </MarketingDocument>
  );
}
