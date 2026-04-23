import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  showToast,
  cn,
} from "@repo/ui";
import { Check, Upload, X } from "lucide-react";
import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DocumentApis } from "../api/create-document-apis";
import { ALLOWED_EXTENSIONS } from "../constants";
import { DocumentTypeCombobox } from "./DocumentTypeCombobox";
import type { EntityType, UploadQueueItem } from "../types";
import { formatFileSize } from "../lib/format-file-size";
import { getFileTypeStyle } from "../lib/file-type-style";
import {
  validateSelectedFile,
  validationToastMessage,
} from "../lib/validate-selected-file";

function newQueueId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export type UploadDocumentsModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entityType: EntityType;
  entityId: number;
  folderId?: number | null;
  /** Property API base for `code-value-types` (category DOCUMENT_TYPE). */
  prtyApiOrigin: string;
  getAccessToken: () => string | null | undefined;
  /** When set, only these `type` strings appear in the combobox. */
  allowedDocumentTypes?: readonly string[];
  /**
   * When no code values with id exist (from the list used in the host for filters),
   * show the amber hint under the field.
   */
  showDocumentTypesEmptyHint?: boolean;
  /**
   * Optional “Manage” flow; same contract as unit type combobox
   * (`open` / `onOpenChange` for a host-provided manage dialog).
   */
  documentTypeManageDialog?: (ctx: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }) => ReactNode;
  uploadedBy?: string;
  apis: DocumentApis;
  onUploadsFinished: () => void;
};

export function UploadDocumentsModal({
  open,
  onOpenChange,
  entityType,
  entityId,
  folderId = null,
  prtyApiOrigin,
  getAccessToken,
  allowedDocumentTypes,
  showDocumentTypesEmptyHint = false,
  documentTypeManageDialog,
  uploadedBy = "",
  apis,
  onUploadsFinished,
}: UploadDocumentsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [docType, setDocType] = useState("");
  const [docTypeColor, setDocTypeColor] = useState<string | undefined>();
  const [expiryDate, setExpiryDate] = useState("");
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!open) {
      setQueue([]);
      setDocType("");
      setDocTypeColor(undefined);
      setExpiryDate("");
      setIsDragging(false);
      setIsUploading(false);
    }
  }, [open]);

  const acceptAttr = ALLOWED_EXTENSIONS.join(",");

  const addFiles = useCallback((files: FileList | File[]) => {
    const list = Array.from(files);
    setQueue((prev) => {
      let acc = prev;
      const names = new Set(
        prev.map((q) => q.raw.name.trim().toLowerCase()),
      );
      for (const f of list) {
        const issue = validateSelectedFile(f, names);
        if (issue) {
          showToast.error({
            title: validationToastMessage(f.name, issue),
          });
          continue;
        }
        names.add(f.name.trim().toLowerCase());
        acc = [
          ...acc,
          {
            id: newQueueId(),
            raw: f,
            status: "waiting",
            progress: 0,
          },
        ];
      }
      return acc;
    });
  }, []);

  const removeAt = (id: string) => {
    setQueue((prev) => prev.filter((q) => q.id !== id));
  };

  const updateItem = (id: string, patch: Partial<UploadQueueItem>) => {
    setQueue((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    );
  };

  const openPicker = () => fileInputRef.current?.click();

  const allDone =
    queue.length > 0 && queue.every((q) => q.status === "done");

  const runUpload = useCallback(async () => {
    if (!docType) {
      showToast.error({ title: "Select a document type first" });
      return;
    }

    setIsUploading(true);
    let successCount = 0;
    try {
      const items = [...queue];
      for (const item of items) {
        if (item.status === "done") continue;

        updateItem(item.id, {
          status: "uploading",
          progress: 0,
          errorMessage: undefined,
        });

        try {
          const uploadData = await apis.uploadFile(item.raw, (pct) => {
            updateItem(item.id, { progress: pct });
          });

          await apis.createDocument({
            entityType,
            entityId,
            folderId,
            documentType: docType,
            fileName: uploadData.originalFileName,
            filePath: uploadData.relativePath || uploadData.fileUrl,
            fileSize: item.raw.size,
            mimeType: item.raw.type || "application/octet-stream",
            expiryDate: expiryDate.trim() ? expiryDate : null,
            uploadedBy,
          });

          updateItem(item.id, { status: "done", progress: 100 });
          successCount += 1;
        } catch {
          updateItem(item.id, {
            status: "error",
            errorMessage: "Upload failed. Try again.",
          });
        }
      }

      onUploadsFinished();
      if (successCount > 0) {
        showToast.success({
          title: `${successCount} file${successCount > 1 ? "s" : ""} uploaded`,
        });
      }
    } finally {
      setIsUploading(false);
    }
  }, [
    apis,
    docType,
    entityId,
    entityType,
    expiryDate,
    folderId,
    onUploadsFinished,
    queue,
    uploadedBy,
  ]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload documents</DialogTitle>
        </DialogHeader>

        <div
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openPicker();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.length) {
              addFiles(e.dataTransfer.files);
            }
          }}
          onClick={openPicker}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 transition-colors",
            isDragging
              ? "border-[#E7AE59] bg-[#FDF6EB]"
              : "border-stone-300 bg-stone-50 hover:border-stone-400 hover:bg-stone-100",
          )}
        >
          <div
            className={cn(
              "flex size-12 items-center justify-center rounded-xl",
              isDragging ? "bg-[#E7AE59]/10" : "bg-stone-200",
            )}
          >
            <Upload
              className={cn(
                "size-5",
                isDragging ? "text-[#E7AE59]" : "text-stone-500",
              )}
            />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-stone-700">
              Drag & drop files here, or{" "}
              <span className="text-[#E7AE59]">browse</span>
            </p>
            <p className="mt-1 text-xs text-stone-400">
              JPG, PNG, PDF, DOCX, XLSX, PPTX, ZIP, RAR, TXT, CSV · Max 10MB
            </p>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptAttr}
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = "";
          }}
        />

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Document type</Label>
            <DocumentTypeCombobox
              value={docType}
              onSelect={(row) => {
                setDocType(row.type);
                setDocTypeColor(row.color);
              }}
              displayColor={docTypeColor}
              disabled={isUploading}
              prtyApiOrigin={prtyApiOrigin}
              getAccessToken={getAccessToken}
              allowedTypes={allowedDocumentTypes}
              manageDialog={documentTypeManageDialog}
            />
            {showDocumentTypesEmptyHint ? (
              <p className="text-xs text-amber-700">
                No document types exist yet. Add code values with category
                DOCUMENT_TYPE.
              </p>
            ) : null}
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Expiry date (optional)</Label>
            <Input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>
        </div>

        {queue.length > 0 ? (
          <div className="mt-4 space-y-2">
            <p className="text-xs font-medium text-stone-600">
              Selected files
            </p>
            {queue.map((item) => {
              const st = getFileTypeStyle(item.raw.type);
              const FileIcon = st.icon;
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-lg border border-stone-200 bg-white px-3 py-2.5"
                >
                  <div
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: st.bg }}
                  >
                    <FileIcon
                      className="size-4"
                      style={{ color: st.color }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-stone-800">
                      {item.raw.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-stone-400">
                        {formatFileSize(item.raw.size)}
                      </span>
                      {item.status === "waiting" ? (
                        <span className="text-[11px] text-stone-400">
                          Waiting…
                        </span>
                      ) : null}
                      {item.status === "uploading" ? (
                        <span className="text-[11px] text-[#E7AE59]">
                          {item.progress}%
                        </span>
                      ) : null}
                      {item.status === "done" ? (
                        <span className="text-[11px] font-medium text-teal-600">
                          Done
                        </span>
                      ) : null}
                      {item.status === "error" ? (
                        <span className="text-[11px] font-medium text-red-600">
                          {item.errorMessage ?? "Error"}
                        </span>
                      ) : null}
                    </div>
                    {item.status === "uploading" ? (
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-stone-100">
                        <div
                          className="h-full rounded-full bg-[#E7AE59] transition-all"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    ) : null}
                  </div>
                  {(item.status === "waiting" || item.status === "error") &&
                  !isUploading ? (
                    <button
                      type="button"
                      onClick={() => removeAt(item.id)}
                      className="shrink-0 rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
                      aria-label="Remove file"
                    >
                      <X className="size-3.5" />
                    </button>
                  ) : null}
                  {item.status === "done" ? (
                    <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-teal-50">
                      <Check className="size-3.5 text-teal-600" />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}

        <DialogFooter className="flex-col gap-3 border-t border-stone-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-stone-400">
            {queue.length} file{queue.length !== 1 ? "s" : ""} selected
            {allDone ? " · All uploaded" : ""}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {allDone ? "Close" : "Cancel"}
            </Button>
            {!allDone ? (
              <Button
                type="button"
                disabled={
                  queue.length === 0 || !docType || isUploading
                }
                className="bg-[#E7AE59] text-white hover:bg-[#D49A42]"
                onClick={() => {
                  void runUpload();
                }}
              >
                {isUploading
                  ? "Uploading…"
                  : `Upload ${queue.length} file${queue.length !== 1 ? "s" : ""}`}
              </Button>
            ) : null}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
