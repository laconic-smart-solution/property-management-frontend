import type { CustomerNotification } from "@customer-app/shared/types/customer-notification.types";

/** Path segments after `/:organizationCode` for router `Link`s. */
export function toNotificationTargetPath(n: CustomerNotification): string {
  const type = String(n.type ?? "").toUpperCase();
  const relatedType = (n.relatedEntityType ?? "").toUpperCase();
  if (relatedType === "ANNOUNCEMENT" || type === "ANNOUNCEMENT") {
    const ref =
      typeof n.relatedEntityId === "number" && Number.isFinite(n.relatedEntityId)
        ? n.relatedEntityId
        : n.referenceId?.trim() && /^\d+$/.test(n.referenceId.trim())
          ? Number.parseInt(n.referenceId.trim(), 10)
          : null;
    if (ref != null) {
      return `notifications?tab=announcements&openAnnouncement=${ref}`;
    }
  }
  if (relatedType.includes("BOOKING")) {
    const relatedId = n.relatedEntityId;
    if (typeof relatedId === "number" && Number.isFinite(relatedId)) {
      return `bookings/${relatedId}`;
    }
    if (n.referenceId?.trim()) {
      return `bookings/${n.referenceId.trim()}`;
    }
  }
  if (relatedType === "TAX_INVOICE") {
    const relatedId = n.relatedEntityId;
    if (typeof relatedId === "number" && Number.isFinite(relatedId)) {
      return `invoices/${relatedId}`;
    }
    if (n.referenceId?.trim() && /^\d+$/.test(n.referenceId.trim())) {
      return `invoices/${n.referenceId.trim()}`;
    }
  }
  if (type === "INVOICE") {
    const relatedId = n.relatedEntityId;
    if (typeof relatedId === "number" && Number.isFinite(relatedId)) {
      return `invoices/${relatedId}`;
    }
    if (n.referenceId?.trim() && /^\d+$/.test(n.referenceId.trim())) {
      return `invoices/${n.referenceId.trim()}`;
    }
  }
  return "notifications";
}

export function relativeTimeFromDateTime(dateTime: string | undefined): string {
  if (!dateTime) return "Just now";
  const target = new Date(dateTime).getTime();
  if (Number.isNaN(target)) return "Just now";
  const diffMs = Date.now() - target;
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(dateTime).toLocaleDateString();
}

export function isUnreadNotification(n: CustomerNotification): boolean {
  const status = String(n.status ?? "").trim().toUpperCase();
  if (!status) return true;
  return status !== "READ";
}
