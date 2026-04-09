import type { LucideIcon } from "lucide-react";
import {
  File,
  FileArchive,
  FileSpreadsheet,
  FileText,
  Image,
  Presentation,
  Sheet,
} from "lucide-react";

export type FileTypeStyle = {
  icon: LucideIcon;
  color: string;
  bg: string;
};

const FILE_TYPE_ICONS: Record<string, FileTypeStyle> = {
  "image/jpeg": {
    icon: Image,
    color: "#0D9488",
    bg: "#F0FDFA",
  },
  "image/png": {
    icon: Image,
    color: "#0D9488",
    bg: "#F0FDFA",
  },
  "image/gif": {
    icon: Image,
    color: "#0D9488",
    bg: "#F0FDFA",
  },
  "image/webp": {
    icon: Image,
    color: "#0D9488",
    bg: "#F0FDFA",
  },
  "application/pdf": {
    icon: FileText,
    color: "#DC2626",
    bg: "#FEF2F2",
  },
  "application/msword": {
    icon: FileText,
    color: "#3730A3",
    bg: "#EEF2FF",
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
    icon: FileText,
    color: "#3730A3",
    bg: "#EEF2FF",
  },
  "application/vnd.ms-excel": {
    icon: Sheet,
    color: "#15803D",
    bg: "#F0FDF4",
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {
    icon: Sheet,
    color: "#15803D",
    bg: "#F0FDF4",
  },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": {
    icon: Presentation,
    color: "#E7AE59",
    bg: "#FDF6EB",
  },
  "text/plain": {
    icon: FileText,
    color: "#78716C",
    bg: "#F5F5F4",
  },
  "text/csv": {
    icon: FileSpreadsheet,
    color: "#78716C",
    bg: "#F5F5F4",
  },
  "application/zip": {
    icon: FileArchive,
    color: "#8B5CF6",
    bg: "#F5F3FF",
  },
  "application/x-rar-compressed": {
    icon: FileArchive,
    color: "#8B5CF6",
    bg: "#F5F3FF",
  },
};

const DEFAULT_FILE_ICON: FileTypeStyle = {
  icon: File,
  color: "#78716C",
  bg: "#F5F5F4",
};

export function getFileTypeStyle(mimeType: string): FileTypeStyle {
  return FILE_TYPE_ICONS[mimeType] ?? DEFAULT_FILE_ICON;
}
