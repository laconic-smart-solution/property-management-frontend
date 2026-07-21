import type { ShellBreadcrumb } from "../../components/PageHeader";

export const BOOKINGS_HOME_PATH = "/home?module=bookings";
export const CUSTOMER_BOOKINGS_PATH = "/bookings/customer-bookings";

export type BookingNavState = {
  from?: string;
};

/** Current path + search for breadcrumb / back navigation. */
export function currentLocationKey(pathname: string, search: string): string {
  return `${pathname}${search}`;
}

function isHomeBookingsPath(path: string | undefined): boolean {
  if (!path) return false;
  try {
    const url = new URL(path, "http://local");
    return url.pathname === "/home" && url.searchParams.get("module") === "bookings";
  } catch {
    return false;
  }
}

/**
 * Home → Booking & Reservation → (optional leaf).
 * `from` should be the previous route (e.g. `/home?module=bookings&bookingFeature=customer-bookings`).
 */
export function customerBookingBreadcrumbs(options: {
  from?: string | null;
  leaf?: string;
  /** When true, "Booking & Reservation" is the current page (no link). */
  moduleIsCurrent?: boolean;
}): ShellBreadcrumb[] {
  const from = options.from?.trim() || undefined;

  let moduleTo: string | undefined = BOOKINGS_HOME_PATH;
  if (options.moduleIsCurrent) {
    moduleTo = undefined;
  } else if (isHomeBookingsPath(from)) {
    moduleTo = from!;
  } else if (from === CUSTOMER_BOOKINGS_PATH || from === "/bookings") {
    moduleTo = from;
  }

  const crumbs: ShellBreadcrumb[] = [
    { label: "Home", to: "/home" },
    { label: "Booking & Reservation", to: moduleTo },
  ];

  if (options.leaf) {
    crumbs.push({ label: options.leaf });
  }

  return crumbs;
}
