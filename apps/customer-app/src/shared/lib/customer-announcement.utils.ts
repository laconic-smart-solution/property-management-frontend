import type { CustomerAnnouncement } from "@customer-app/shared/types/customer-announcement.types";

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function toDateTimeMs(date: string, time: string): number {
  return new Date(`${date}T${time}:00`).getTime();
}

export function isActivePublishedAnnouncement(row: CustomerAnnouncement): boolean {
  if (row.status !== "PUBLISHED") return false;
  const now = Date.now();
  if (toDateTimeMs(row.publishDate, row.publishTime || "00:00") > now) return false;
  if (row.expiryDate && toDateTimeMs(row.expiryDate, row.expiryTime || "23:59") < now) return false;
  return true;
}

export function relativeTimeFromDate(date: string): string {
  const target = new Date(`${date}T00:00:00`).getTime();
  const diffMs = Date.now() - target;
  const diffHours = Math.floor(diffMs / 3600000);
  if (diffHours < 24) return `${Math.max(1, diffHours)} hours ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} days ago`;
  return new Date(`${date}T00:00:00`).toLocaleDateString();
}

export function formatFullDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Shown after the customer completes an announcement action (list + detail). */
export function completedAnnouncementActionHeadline(
  actionType: string | null | undefined,
): string {
  const t = String(actionType ?? "").trim().toUpperCase();
  switch (t) {
    case "POLL":
      return "Your response was recorded";
    case "PAYMENT":
      return "Payment successful";
    case "CTA":
      return "Action completed";
    case "ACK":
      return "Acknowledged";
    default:
      return "Action taken";
  }
}

export function announcementActionCompletedAtLabel(
  actionCompletedAtIso: string | null | undefined,
): string | null {
  if (!actionCompletedAtIso?.trim()) return null;
  const ms = new Date(actionCompletedAtIso).getTime();
  if (Number.isNaN(ms)) return null;
  return `Completed ${new Date(ms).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  })}`;
}

export function isAnnouncementActionCompleted(
  row: CustomerAnnouncement,
): boolean {
  return (
    row.requiresAction === true &&
    String(row.actionStatus ?? "").toUpperCase() === "COMPLETED"
  );
}
