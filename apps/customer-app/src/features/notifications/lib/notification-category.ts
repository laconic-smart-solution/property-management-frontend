import type { CustomerNotification } from "@customer-app/shared/types/customer-notification.types";

export type NotificationCategory =
  | "booking"
  | "payment"
  | "maintenance"
  | "announcement"
  | "general";

export function notificationCategory(n: CustomerNotification): NotificationCategory {
  const haystack = [n.type, n.relatedEntityType, n.eventType]
    .map((v) => String(v ?? "").toUpperCase())
    .join(" ");
  if (haystack.includes("ANNOUNCEMENT")) return "announcement";
  if (haystack.includes("MAINTENANCE")) return "maintenance";
  if (
    haystack.includes("INVOICE") ||
    haystack.includes("PAYMENT") ||
    haystack.includes("RECEIPT")
  ) {
    return "payment";
  }
  if (haystack.includes("BOOKING")) return "booking";
  return "general";
}

export function notificationCategoryLabel(category: NotificationCategory): string {
  switch (category) {
    case "booking":
      return "Booking";
    case "payment":
      return "Payment";
    case "maintenance":
      return "Maintenance";
    case "announcement":
      return "Announcement";
    default:
      return "Update";
  }
}
