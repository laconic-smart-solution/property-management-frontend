import type { CustomerNotification } from "@customer-app/shared/types/customer-notification.types";

/** API / WebSocket may send numeric ids as numbers; normalize for routing. */
function parsePositiveId(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.trunc(value);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^\d+$/.test(trimmed)) {
      const n = Number.parseInt(trimmed, 10);
      return Number.isFinite(n) && n > 0 ? n : null;
    }
  }
  return null;
}

/** Path segments after `/:organizationCode` for router `Link`s. */
export function toNotificationTargetPath(n: CustomerNotification): string {
  const type = String(n.type ?? "").toUpperCase();
  const relatedType = (n.relatedEntityType ?? "").toUpperCase();
  const referenceId = parsePositiveId(n.referenceId);
  const relatedEntityId = parsePositiveId(n.relatedEntityId);

  if (relatedType === "ANNOUNCEMENT" || type === "ANNOUNCEMENT") {
    const ref = relatedEntityId ?? referenceId;
    if (ref != null) {
      return `notifications?tab=announcements&openAnnouncement=${ref}`;
    }
  }
  if (relatedType.includes("BOOKING")) {
    if (relatedEntityId != null) {
      return `bookings/${relatedEntityId}`;
    }
    if (referenceId != null) {
      return `bookings/${referenceId}`;
    }
  }
  if (relatedType === "TAX_INVOICE") {
    if (relatedEntityId != null) {
      return `invoices/${relatedEntityId}`;
    }
    if (referenceId != null) {
      return `invoices/${referenceId}`;
    }
  }
  if (type === "INVOICE") {
    if (relatedEntityId != null) {
      return `invoices/${relatedEntityId}`;
    }
    if (referenceId != null) {
      return `invoices/${referenceId}`;
    }
  }
  const eventType = String(n.eventType ?? "").toUpperCase();
  if (
    eventType === "MAINTENANCE_CHARGE_PROPOSED" ||
    (type === "MAINTENANCE" && relatedType === "MAINTENANCE_TICKET")
  ) {
    const ticketId = relatedEntityId;
    const contractId = referenceId;
    if (ticketId != null && contractId != null) {
      return `leases/${contractId}/maintenance/${ticketId}`;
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
