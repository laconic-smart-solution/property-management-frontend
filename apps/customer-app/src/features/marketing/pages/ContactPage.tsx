import { MarketingDocument } from "@customer-app/features/marketing/components/MarketingDocument";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
import { customerOrganizationDisplayName } from "@customer-app/shared/lib/customer-org-brand";

export function ContactPage() {
  const { organization, organizationCode } = useCustomerOrganization();
  const brand = customerOrganizationDisplayName(organization, organizationCode);

  return (
    <MarketingDocument title="Contact us">
      <p>
        For questions about your account, a booking, or your lease, the fastest path is usually
        your property or operator team through the in-app messaging and notification channels
        you already use.
      </p>
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-6">
        <h2 className="text-base font-semibold text-stone-900">Platform support</h2>
        <p className="mt-2">
          For product or technical issues with {brand} or this website, contact your organization’s
          administrator or the support channel they provide. Replace this block with your real
          support email, phone, or ticketing link when you go live.
        </p>
      </div>
      <p className="text-stone-500">
        We do not use this demo page to collect or store messages — add your production contact
        details in this copy when you deploy.
      </p>
    </MarketingDocument>
  );
}
