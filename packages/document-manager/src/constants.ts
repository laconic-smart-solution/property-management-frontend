import type { DocumentType } from "./types";

export const ALLOWED_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".pptx",
  ".txt",
  ".csv",
  ".zip",
  ".rar",
] as const;

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
  "application/zip",
  "application/x-rar-compressed",
] as const;

export const MAX_FILE_SIZE = 10 * 1024 * 1024;

export const DOCUMENT_TYPE_COLORS: Record<
  DocumentType,
  { bg: string; text: string }
> = {
  ID_CARD: { bg: "#EEF2FF", text: "#3730A3" },
  PASSPORT: { bg: "#F5F3FF", text: "#5B21B6" },
  REGISTRATION: { bg: "#FDF6EB", text: "#8B6520" },
  CONTRACT: { bg: "#F0FDFA", text: "#115E59" },
  FLOOR_PLAN: { bg: "#FDF2F8", text: "#9D174D" },
  PHOTO: { bg: "#F0FDFA", text: "#0D9488" },
  REPORT: { bg: "#FFF7ED", text: "#9A3412" },
  OTHER: { bg: "#F5F5F4", text: "#44403C" },
};

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  ID_CARD: "ID Card",
  PASSPORT: "Passport",
  REGISTRATION: "Registration",
  CONTRACT: "Contract",
  FLOOR_PLAN: "Floor plan",
  PHOTO: "Photo",
  REPORT: "Report",
  OTHER: "Other",
};
