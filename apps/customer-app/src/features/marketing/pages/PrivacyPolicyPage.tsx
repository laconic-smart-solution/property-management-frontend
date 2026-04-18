import { MarketingDocument } from "@customer-app/features/marketing/components/MarketingDocument";

export function PrivacyPolicyPage() {
  return (
    <MarketingDocument title="Privacy policy">
      <p className="text-stone-500">
        Last updated: {new Date().getFullYear()}. Placeholder for demos — replace with a
        privacy notice that reflects your actual data practices and jurisdiction.
      </p>
      <h2 className="text-lg font-semibold text-stone-900">Who we are</h2>
      <p>
        This application is operated on behalf of your workspace or property operator. The
        operator decides what personal data is collected, why it is processed, and how long it
        is retained, subject to this policy and applicable law.
      </p>
      <h2 className="text-lg font-semibold text-stone-900">Data we may process</h2>
      <p>
        Depending on how the platform is configured, this may include account details (such as
        name and email), booking and lease-related information, messages you send through the
        app, device and usage logs for security and reliability, and content you upload (for
        example documents).
      </p>
      <h2 className="text-lg font-semibold text-stone-900">How we use data</h2>
      <p>
        We use data to provide and improve the service, authenticate users, process bookings and
        related payments as integrated in your journey, communicate about your tenancy, comply
        with legal obligations, and protect the security of the platform.
      </p>
      <h2 className="text-lg font-semibold text-stone-900">Sharing</h2>
      <p>
        Data may be shared with your operator, service providers that host or support the
        platform under contract, and authorities when required by law. We do not sell your
        personal information.
      </p>
      <h2 className="text-lg font-semibold text-stone-900">Your rights</h2>
      <p>
        Depending on where you live, you may have rights to access, correct, delete, or export
        certain data, or to object to or restrict some processing. Contact your operator to
        exercise these rights in line with their process.
      </p>
    </MarketingDocument>
  );
}
