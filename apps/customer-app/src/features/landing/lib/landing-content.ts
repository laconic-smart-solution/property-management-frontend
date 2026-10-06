/**
 * Tenant-facing capabilities shown on the marketing landing page.
 */
export const TENANT_CAPABILITY_GROUPS = [
  {
    title: "Book spaces",
    description:
      "Browse live availability and reserve hot desks, meeting rooms, and private offices.",
    href: "explore/units",
    cta: "Browse spaces",
    icon: "calendar" as const,
  },
  {
    title: "Pay from bookings",
    description:
      "Check payment status, complete checkout, and download receipts from each reservation.",
    href: "bookings",
    cta: "My bookings",
    icon: "receipt" as const,
  },
  {
    title: "Request service",
    description:
      "Submit maintenance from your lease and follow progress until it is resolved.",
    href: "leases",
    cta: "My leases",
    icon: "wrench" as const,
  },
  {
    title: "Stay in touch",
    description:
      "Message your property team and get booking, payment, and announcement updates.",
    href: "messages",
    cta: "Messages",
    icon: "message" as const,
  },
  {
    title: "Manage your account",
    description:
      "Keep your profile, lease documents, and notification preferences in one place.",
    href: "profile",
    cta: "Account",
    icon: "user" as const,
  },
] as const;
