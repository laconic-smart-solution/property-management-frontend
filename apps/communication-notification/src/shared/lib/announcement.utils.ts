import type {
  Announcement,
  AnnouncementFilter,
  AnnouncementPageRequest,
  AnnouncementStatus,
  CommPageResult,
} from "@communication-notification/shared/types/comm-api.types";

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function toDateTime(date: string, time: string): number {
  return new Date(`${date}T${time}:00`).getTime();
}

export function getEffectiveStatus(row: Announcement): AnnouncementStatus {
  const now = Date.now();
  const publishAt = toDateTime(row.publishDate, row.publishTime || "00:00");
  if (row.status === "PUBLISHED" && publishAt > now) {
    return "DRAFT";
  }
  if (
    row.status === "PUBLISHED" &&
    row.expiryDate &&
    toDateTime(row.expiryDate, row.expiryTime || "23:59") < now
  ) {
    return "EXPIRED";
  }
  return row.status;
}

export function applyAnnouncementFilter(
  rows: Announcement[],
  filter?: AnnouncementFilter,
): Announcement[] {
  if (!filter) return rows;
  return rows.filter((r) => {
    if (filter.entityType && r.entityType !== filter.entityType) return false;
    if (filter.entityId != null && r.entityId !== filter.entityId) return false;
    if (filter.createdBy != null && r.createdBy !== filter.createdBy) return false;
    if (filter.priority && r.priority !== filter.priority) return false;
    if (filter.targetAudience && r.targetAudience !== filter.targetAudience) return false;
    if (filter.status && getEffectiveStatus(r) !== filter.status) return false;
    if (filter.publishDate && r.publishDate !== filter.publishDate) return false;
    if (filter.expiryDate && r.expiryDate !== filter.expiryDate) return false;
    if (filter.title && !r.title.toLowerCase().includes(filter.title.toLowerCase())) return false;
    return true;
  });
}

export function toPageResult(
  source: Announcement[],
  req: AnnouncementPageRequest,
): CommPageResult<Announcement> {
  const pageNumber = Math.max(1, req.pageNumber || 1);
  const pageSize = Math.min(500, Math.max(1, req.pageSize || 20));
  const filtered = applyAnnouncementFilter(source, req.filter);
  const sorted = [...filtered].sort((a, b) => {
    const order = req.sortOrder === "ASC" ? 1 : -1;
    const by = req.sortBy ?? "createdAt";
    const av = String((a as unknown as Record<string, unknown>)[by] ?? "");
    const bv = String((b as unknown as Record<string, unknown>)[by] ?? "");
    return av.localeCompare(bv) * order;
  });
  const start = (pageNumber - 1) * pageSize;
  const data = sorted.slice(start, start + pageSize);
  const totalCount = sorted.length;
  return { data, totalCount, totalPages: Math.max(1, Math.ceil(totalCount / pageSize)) };
}
