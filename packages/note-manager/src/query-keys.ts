import type { EntityType, NotePageableRequest } from "./types";

export const noteManagerKeys = {
  all: ["note-manager"] as const,
  notes: ["note-manager", "notes"] as const,
  entity: (entityType: EntityType, entityId: number) =>
    [...noteManagerKeys.notes, entityType, entityId] as const,
  /** Full key for a pageable list fetch (must match the request shape). */
  pageable: (req: NotePageableRequest) =>
    [
      ...noteManagerKeys.entity(req.filter.entityType, req.filter.entityId),
      "pageable",
      req.pageNumber,
      req.pageSize,
      req.sortBy ?? "",
      req.sortOrder ?? "",
      req.filter.pinned ?? "ALL",
      req.filter.title ?? "",
    ] as const,
};
