import { showToast } from "@repo/ui";
import type { SvoPersistedFile } from "@service-offer/shared/types/svo-api.types";

const MAX_PERSIST_BYTES = 1_500_000;

const ALLOWED_AGREEMENT = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

/** Template uploads: PDF and DOCX only (no legacy .doc). */
export function isAllowedAgreementMime(mime: string, fileName: string): boolean {
  if (ALLOWED_AGREEMENT.has(mime)) return true;
  const lower = fileName.toLowerCase();
  return lower.endsWith(".pdf") || lower.endsWith(".docx");
}

export function readFileAsPersisted(file: File, id: string): Promise<SvoPersistedFile> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_PERSIST_BYTES) {
      showToast.warning({
        title: "File not stored in browser",
        description: `“${file.name}” is over ${(MAX_PERSIST_BYTES / 1_000_000).toFixed(1)}MB. It will be skipped until an API is connected.`,
      });
      resolve({
        id,
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        size: file.size,
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = reader.result;
      if (typeof res !== "string") {
        reject(new Error("Invalid read result"));
        return;
      }
      const comma = res.indexOf(",");
      const b64 = comma >= 0 ? res.slice(comma + 1) : res;
      resolve({
        id,
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        size: file.size,
        dataBase64: b64,
      });
    };
    reader.onerror = () => reject(reader.error ?? new Error("Read failed"));
    reader.readAsDataURL(file);
  });
}

export function newSvoFileId(): string {
  return `f-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}
