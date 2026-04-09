import {
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
} from "../constants";

function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i).toLowerCase() : "";
}

export type FileValidationIssue =
  | "extension"
  | "mime"
  | "size"
  | "duplicate";

export function validateSelectedFile(
  file: File,
  existingNamesLower: Set<string>,
): FileValidationIssue | null {
  const lower = file.name.trim().toLowerCase();
  if (existingNamesLower.has(lower)) return "duplicate";

  const ext = extOf(file.name);
  if (!ext || !(ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) {
    return "extension";
  }

  if (
    file.type &&
    !(ALLOWED_MIME_TYPES as readonly string[]).includes(file.type)
  ) {
    return "mime";
  }

  if (file.size > MAX_FILE_SIZE) return "size";

  return null;
}

export function validationToastMessage(
  fileName: string,
  issue: FileValidationIssue,
): string {
  switch (issue) {
    case "duplicate":
      return `${fileName} is already in the upload queue.`;
    case "size":
      return `${fileName} exceeds the 10MB limit.`;
    default:
      return `${fileName} is not a supported file type.`;
  }
}
