/**
 * Tenant-facing capabilities derived from Attachment 2 (Software Features & Functions).
 * Maps platform modules to what customers can do in this app.
 */
export const TENANT_CAPABILITY_GROUPS = [
  {
    title: "Booking & reservations",
    description:
      "See live availability, create and change reservations, use a booking calendar, and review history.",
    bullets: [
      "Availability & reservation creation",
      "Calendar scheduling & modifications",
      "Reservation history",
    ],
    href: "/explore/floors",
    cta: "Explore spaces",
  },
  {
    title: "Billing & payments",
    description:
      "View invoices, track balances, pay online, and keep a clear record of transactions.",
    bullets: ["Invoices & statements", "Payment status & digital payments", "Financial history"],
    href: "/billing",
    cta: "Open billing",
  },
  {
    title: "Maintenance & service",
    description:
      "Submit requests from a lease, track status (pending, doing, resolved), and review history.",
    bullets: ["Lease-scoped requests", "Simple status tracking", "Request history per lease"],
    href: "/leases",
    cta: "My leases",
  },
  {
    title: "Communication & notifications",
    description:
      "Message property teams, receive booking and maintenance updates, and see announcements.",
    bullets: ["In-app messaging", "Email & booking alerts", "Announcements"],
    href: "/messages",
    cta: "Messages",
  },
  {
    title: "Your account & lease",
    description:
      "Manage your profile, lease, documents, and notification preferences in one place.",
    bullets: ["Profile & lease", "Document storage", "Notification settings"],
    href: "/profile",
    cta: "Account",
  },
] as const;
