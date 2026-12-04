/**
 * Copy for the marketing landing page. Keep it short and customer-facing.
 */

export const HOW_IT_WORKS_STEPS = [
  {
    title: "Discover & pick your slot",
    description:
      "Filter by city, type and price, check availability, and open a space for photos, rates and house rules.",
  },
  {
    title: "Book or hold online",
    description:
      "Reserve by the hour or day, or request a holding deposit for monthly rentals. See the full price with VAT before you confirm.",
  },
  {
    title: "Manage everything in one place",
    description:
      "Pay invoices, download receipts, track leases, request maintenance and message the property team from your account.",
  },
] as const;

/** Member capabilities after sign-in. `href` is relative to the app root. */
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
    title: "Pay & get receipts",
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
    cta: "My spaces",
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
    title: "Your account",
    description:
      "Keep your profile, lease documents, and notification preferences in one place.",
    href: "profile",
    cta: "Account",
    icon: "user" as const,
  },
] as const;

export const ABOUT_VALUES = [
  {
    title: "Clarity first",
    description:
      "Every price shows VAT up front, every booking has a clear status, and every invoice says exactly what it is for.",
  },
  {
    title: "Fast to book",
    description:
      "Find a space and confirm it in minutes — no calls, no forms in triplicate.",
  },
  {
    title: "One place for everything",
    description:
      "Bookings, leases, invoices, maintenance and messages live together instead of across email threads.",
  },
] as const;

export const FAQ_ITEMS = [
  {
    q: "How do I book a space?",
    a: "Open Explore, pick a space, choose your date and time, and review the price with VAT. Some spaces confirm instantly; others need approval from the property team.",
  },
  {
    q: "What happens after my booking is approved?",
    a: "You will see an invoice on the booking. Pay it online within the payment window shown to keep the reservation.",
  },
  {
    q: "Can I change or cancel a booking?",
    a: "Open the booking and use Modify or Cancel. These options are shown whenever they are available for that booking.",
  },
  {
    q: "What is a holding deposit?",
    a: "For monthly rentals you can reserve a unit with a holding deposit while the lease paperwork is prepared. You can track and extend it from My Spaces.",
  },
  {
    q: "How do I contact the property team?",
    a: "Sign in and open Messages for live chat, or use the contact details on this page.",
  },
] as const;
