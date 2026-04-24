import { showToast } from "@repo/ui";
import type { SvoPersistedFile } from "@service-offer/shared/types/svo-api.types";

export function downloadSvoPersistedFile(f: SvoPersistedFile): void {
  if (!f.dataBase64) {
    showToast.info({
      title: "Download unavailable in browser",
      description:
        "This attachment was not fully stored. Upload a new file to replace it once the API is connected, or add a smaller file (under 1.5MB) for local preview.",
    });
    return;
  }
  try {
    const bstr = atob(f.dataBase64);
    const u8 = new Uint8Array(bstr.length);
    for (let i = 0; i < bstr.length; i++) u8[i] = bstr.charCodeAt(i);
    const blob = new Blob([u8], { type: f.mimeType || "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = f.name;
    a.click();
    URL.revokeObjectURL(url);
  } catch {
    showToast.error({ title: "Could not download file" });
  }
}
