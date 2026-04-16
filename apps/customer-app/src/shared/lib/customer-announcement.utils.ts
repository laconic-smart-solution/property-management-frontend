import type { CustomerAnnouncement } from "@customer-app/shared/types/customer-announcement.types";

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function isActivePublishedAnnouncement(row: CustomerAnnouncement): boolean {
  if (row.status !== "PUBLISHED") return false;
  if (row.publishDate > todayIso()) return false;
  if (row.expiryDate && row.expiryDate < todayIso()) return false;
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
