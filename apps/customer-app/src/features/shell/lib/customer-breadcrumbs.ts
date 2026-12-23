import { appHref } from "@customer-app/shared/lib/app-href";

export type CustomerBreadcrumb = {
  label: string;
  href?: string;
};

const HOME: CustomerBreadcrumb = { label: "Home", href: appHref() };

function isNumericId(value: string | undefined): boolean {
  return Boolean(value && /^\d+$/.test(value));
}

function current(label: string): CustomerBreadcrumb {
  return { label };
}

function link(label: string, path: string): CustomerBreadcrumb {
  return { label, href: appHref(path) };
}

/**
 * Breadcrumbs for customer-app routes. Returns an empty list on the home page.
 */
export function customerBreadcrumbsForPath(pathname: string): CustomerBreadcrumb[] {
  const parts = (pathname.split("?")[0] ?? "").split("/").filter(Boolean);
  if (parts.length === 0) return [];

  const [a, b, c, d, e, f] = parts;

  switch (a) {
    case "about":
      return [HOME, current("About")];
    case "contact":
      return [HOME, current("Contact")];
    case "terms":
      return [HOME, current("Terms of service")];
    case "privacy":
      return [HOME, current("Privacy policy")];
    case "cookies":
      return [HOME, current("Cookie policy")];
    case "explore":
      return exploreCrumbs(b, c, d);
    case "dashboard":
      return [HOME, current("Dashboard")];
    case "bookings":
      return bookingsCrumbs(b, c);
    case "invoices":
      if (!b) return [HOME, current("Invoices")];
      return [HOME, link("Invoices", "invoices"), current("Invoice")];
    case "holding-deposits":
      if (!b) return [HOME, current("Holding deposits")];
      return [HOME, { label: "Holding deposits", href: appHref("leases") + "?tab=holds" }, current("Agreement")];
    case "leases":
      return leasesCrumbs(b, c, d, e, f);
    case "messages":
      if (!b) return [HOME, current("Messages")];
      return [HOME, link("Messages", "messages"), current("Conversation")];
    case "notifications":
      return [HOME, current("Notifications")];
    case "profile":
      return profileCrumbs(b);
    default:
      return [HOME, current("Page not found")];
  }
}

function exploreCrumbs(
  b: string | undefined,
  c: string | undefined,
  d: string | undefined,
): CustomerBreadcrumb[] {
  const spaces = link("Spaces", "explore/units");
  if (!b || b === "units") return [HOME, current("Spaces")];
  if (b === "projects") {
    if (c && d === "units") {
      return [HOME, spaces, link("Projects", "explore/projects"), current("Units")];
    }
    return [HOME, spaces, current("Projects")];
  }
  if (b === "buildings") {
    if (c && d === "units") {
      return [HOME, spaces, link("Buildings", "explore/buildings"), current("Units")];
    }
    return [HOME, spaces, current("Buildings")];
  }
  if (b === "floor-plan") {
    if (c) {
      return [HOME, spaces, link("Floor plans", "explore/floor-plan"), current("Floor plan")];
    }
    return [HOME, spaces, current("Floor plans")];
  }
  if (b === "floors") {
    if (c) {
      return [HOME, spaces, link("Floors", "explore/floors"), current("Floor")];
    }
    return [HOME, spaces, current("Floors")];
  }
  if (isNumericId(b)) {
    return [HOME, spaces, current("Space")];
  }
  return [HOME, current("Spaces")];
}

function bookingsCrumbs(b: string | undefined, c: string | undefined): CustomerBreadcrumb[] {
  const list = link("Bookings", "bookings");
  if (!b) return [HOME, current("Bookings")];
  if (b === "new") return [HOME, list, current("Book multiple")];
  if (c === "confirmation") return [HOME, list, current("Confirmation")];
  if (c === "modify") return [HOME, list, current("Modify")];
  if (c === "receipt") return [HOME, list, current("Receipt")];
  return [HOME, list, current("Booking")];
}

function leasesCrumbs(
  b: string | undefined,
  c: string | undefined,
  d: string | undefined,
  e: string | undefined,
  f: string | undefined,
): CustomerBreadcrumb[] {
  const list = link("My Spaces", "leases");
  if (!b) return [HOME, current("My Spaces")];
  if (b === "rental") {
    return [HOME, list, current("Rental contract")];
  }
  const lease = link("Lease", `leases/${b}`);
  if (c === "agreement-preview") return [HOME, list, lease, current("Agreement")];
  if (c === "maintenance") {
    const maint = link("Maintenance", `leases/${b}/maintenance`);
    if (!d) return [HOME, list, lease, current("Maintenance")];
    if (d === "new") return [HOME, list, lease, maint, current("New request")];
    if (f === "receipt" || e === "receipt") {
      return [HOME, list, lease, maint, current("Receipt")];
    }
    return [HOME, list, lease, maint, current("Ticket")];
  }
  return [HOME, list, current("Lease")];
}

function profileCrumbs(b: string | undefined): CustomerBreadcrumb[] {
  const profile = link("Profile", "profile");
  if (!b) return [HOME, current("Profile")];
  if (b === "edit") return [HOME, profile, current("Edit")];
  if (b === "documents") return [HOME, profile, current("Documents")];
  if (b === "notifications") return [HOME, profile, current("Notifications")];
  if (b === "lease") return [HOME, profile, current("Lease")];
  return [HOME, current("Profile")];
}
