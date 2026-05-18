import { MarketingDocument } from "@customer-app/features/marketing/components/MarketingDocument";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
import { customerOrganizationDisplayName } from "@customer-app/shared/lib/customer-org-brand";

export function TermsOfServicePage() {
  const { organization, organizationCode } = useCustomerOrganization();
  const brand = customerOrganizationDisplayName(organization, organizationCode);

  return (
    <MarketingDocument title="Terms of service">
      <p className="text-stone-500">
        Last updated: {new Date().getFullYear()}. This is placeholder text for development and
        demos. Replace it with terms reviewed by your legal counsel before production use.
      </p>
      <h2 className="text-lg font-semibold text-stone-900">1. The service</h2>
      <p>
        {brand} provides software that allows authorized users to view spaces, make
        bookings, and access related tenant workflows as enabled by your operator. Features
        available to you depend on your operator’s configuration and your account permissions.
      </p>
      <h2 className="text-lg font-semibold text-stone-900">2. Acceptable use</h2>
      <p>
        You agree to use the service only for lawful purposes and in line with any policies
        communicated by your operator. You must not attempt to disrupt the service, access data
        you are not entitled to, or misuse automation against the platform.
      </p>
      <h2 className="text-lg font-semibold text-stone-900">3. Accounts and security</h2>
      <p>
        You are responsible for safeguarding your login credentials and for activity under your
        account. Notify your operator or support if you suspect unauthorized access.
      </p>
      <h2 className="text-lg font-semibold text-stone-900">4. Changes</h2>
      <p>
        We may update these terms or the service. Material changes should be communicated
        according to your operator’s process. Continued use after changes constitutes acceptance
        unless applicable law requires otherwise.
      </p>
      <h2 className="text-lg font-semibold text-stone-900">5. Disclaimer</h2>
      <p>
        The service is provided on an “as is” basis to the extent permitted by law. Your
        contract with your operator (for example, a lease or membership agreement) governs your
        rights regarding the underlying space and fees.
      </p>
    </MarketingDocument>
  );
}
