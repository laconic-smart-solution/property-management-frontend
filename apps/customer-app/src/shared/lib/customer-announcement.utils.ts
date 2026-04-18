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
