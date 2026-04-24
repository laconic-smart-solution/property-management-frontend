import { showToast } from "@repo/ui";
import { svoFetchAgreementBlob, svoFetchLinkedBlob } from "@service-offer/shared/api/svo-lily-api";
import type { SvoPersistedFile } from "@service-offer/shared/types/svo-api.types";

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Download a persisted file. Uses Lily when {@link SvoPersistedFile.apiDownload} is set, otherwise
 * decodes `dataBase64` (local legacy).
 */
export async function downloadSvoPersistedFile(f: SvoPersistedFile): Promise<void> {
  const direct = f.fileUrl?.trim();
  if (direct) {
    window.open(direct, "_blank", "noopener,noreferrer");
    return;
  }
  if (f.apiDownload) {
    try {
      const { serviceOfferId, linkedId } = f.apiDownload;
      const blob =
        linkedId != null
          ? await svoFetchLinkedBlob(serviceOfferId, linkedId)
          : await svoFetchAgreementBlob(serviceOfferId);
      triggerDownload(blob, f.name);
    } catch {
      showToast.error({ title: "Could not download file" });
    }
    return;
  }
  if (!f.dataBase64) {
    showToast.info({
      title: "Download unavailable in browser",
      description:
        "This attachment was not fully stored. Upload a new file, or use a copy under 1.5MB for local preview.",
    });
    return;
  }
  try {
    const bstr = atob(f.dataBase64);
    const u8 = new Uint8Array(bstr.length);
    for (let i = 0; i < bstr.length; i++) u8[i] = bstr.charCodeAt(i);
    const blob = new Blob([u8], { type: f.mimeType || "application/octet-stream" });
    triggerDownload(blob, f.name);
  } catch {
    showToast.error({ title: "Could not download file" });
  }
}
