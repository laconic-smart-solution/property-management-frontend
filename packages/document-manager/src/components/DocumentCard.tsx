import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui";
import { Download, FolderInput, MoreVertical, Trash2 } from "lucide-react";
import { DOCUMENT_TYPE_COLORS, DOCUMENT_TYPE_LABELS } from "../constants";
import type { DocuDocumentDto, DocumentType } from "../types";
import { formatDisplayDate } from "../lib/format-date";
import { formatFileSize } from "../lib/format-file-size";
import { getFileTypeStyle } from "../lib/file-type-style";
import { isNearExpiry } from "../lib/is-near-expiry";

function extensionLabel(fileName: string): string {
  const i = fileName.lastIndexOf(".");
  return i >= 0 ? `.${fileName.slice(i + 1).toLowerCase()}` : "file";
}

function typeStyle(dt: string): { bg: string; text: string; label: string } {
  if (dt in DOCUMENT_TYPE_COLORS) {
    const t = dt as DocumentType;
    return {
      ...DOCUMENT_TYPE_COLORS[t],
      label: DOCUMENT_TYPE_LABELS[t],
    };
  }
  return {
    bg: DOCUMENT_TYPE_COLORS.OTHER.bg,
    text: DOCUMENT_TYPE_COLORS.OTHER.text,
    label: dt,
  };
}

export type DocumentCardProps = {
  document: DocuDocumentDto;
  readOnly?: boolean;
  onDownload: (doc: DocuDocumentDto) => void;
  onRequestMove: (doc: DocuDocumentDto) => void;
  onRequestDelete: (doc: DocuDocumentDto) => void;
};

export function DocumentCard({
  document: doc,
  readOnly,
  onDownload,
  onRequestMove,
  onRequestDelete,
}: DocumentCardProps) {
  const fileTypeIcon = getFileTypeStyle(doc.mimeType || "");
  const Icon = fileTypeIcon.icon;
  const docTypeKey =
    doc.documentType != null && String(doc.documentType).trim() !== ""
      ? String(doc.documentType)
      : "OTHER";
  const badge = typeStyle(docTypeKey);
  const uploadedBy = doc.uploadedBy?.trim() || "—";

  return (
    <div className="group overflow-hidden rounded-xl border border-stone-200 bg-white transition-all hover:border-stone-300 hover:shadow-sm">
      <div
        className="flex flex-col items-center justify-center gap-2 px-4 py-6"
        style={{ backgroundColor: fileTypeIcon.bg }}
      >
        <Icon
          className="size-8"
          style={{ color: fileTypeIcon.color }}
          aria-hidden
        />
        <span className="text-xs text-stone-500">
          {extensionLabel(doc.fileName)} · {formatFileSize(doc.fileSize)}
        </span>
      </div>

      <div className="p-3">
        <p
          className="truncate text-sm font-medium text-stone-900"
          title={doc.fileName}
        >
          {doc.fileName}
        </p>

        <span
          className="mt-1.5 inline-flex rounded-md px-2 py-0.5 text-[10px] font-medium"
          style={{
            backgroundColor: badge.bg,
            color: badge.text,
          }}
        >
          {badge.label}
        </span>

        <p className="mt-2 text-[11px] text-stone-400">
          {doc.uploadedAt
            ? `Uploaded ${formatDisplayDate(doc.uploadedAt)}`
            : "Uploaded —"}{" "}
          · {uploadedBy}
        </p>

        {/* {doc.expiryDate && isNearExpiry(doc.expiryDate) ? (
          <p className="mt-1 text-[11px] font-medium text-orange-600">
            Expires {formatDisplayDate(doc.expiryDate)}
          </p>
        ) : null} */}

        <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-auto gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#E7AE59] hover:bg-[#FDF6EB]"
            onClick={() => onDownload(doc)}
          >
            <Download className="size-3.5" />
            Download
          </Button>

          {!readOnly ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="rounded-md p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-600"
                  aria-label="More actions"
                >
                  <MoreVertical className="size-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onDownload(doc)}>
                  <Download className="mr-2 size-3.5" />
                  Download
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onRequestMove(doc)}>
                  <FolderInput className="mr-2 size-3.5" />
                  Move folder
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-red-600"
                  onClick={() => onRequestDelete(doc)}
                >
                  <Trash2 className="mr-2 size-3.5" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </div>
    </div>
  );
}
