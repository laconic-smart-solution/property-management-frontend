/** Payload extracted from the clipboard for inserting into TipTap. */
export type ClipboardImagePayload =
  | { kind: "file"; file: File }
  | { kind: "url"; src: string };

function isImageMime(type: string): boolean {
  return type.startsWith("image/");
}

function isImageFile(file: File): boolean {
  if (isImageMime(file.type)) return true;
  return /\.(png|jpe?g|gif|webp|bmp|svg|ico)$/i.test(file.name);
}

function dataUrlToFile(dataUrl: string): File | null {
  try {
    const match = /^data:([^;,]+)?(?:;base64)?,(.*)$/i.exec(dataUrl.trim());
    if (!match?.[2]) return null;
    const mime = match[1] || "image/png";
    const base64 = match[2];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const ext = mime.split("/")[1]?.replace(/\+.*/, "") || "png";
    return new File([bytes], `pasted-image.${ext}`, { type: mime });
  } catch {
    return null;
  }
}

function readImageFromHtml(html: string): ClipboardImagePayload | null {
  if (!html.trim()) return null;
  const doc = new DOMParser().parseFromString(html, "text/html");
  const img = doc.querySelector("img");
  const src = img?.getAttribute("src")?.trim();
  if (!src) return null;

  if (src.startsWith("data:image/")) {
    const file = dataUrlToFile(src);
    return file ? { kind: "file", file } : null;
  }

  if (/^https?:\/\//i.test(src) || src.startsWith("/")) {
    return { kind: "url", src };
  }

  return null;
}

/**
 * Reads an image from the system clipboard (file copy, screenshot, browser “copy image”).
 */
export function extractImageFromClipboard(data: DataTransfer | null): ClipboardImagePayload | null {
  if (!data) return null;

  for (const file of Array.from(data.files)) {
    if (isImageFile(file)) {
      return { kind: "file", file };
    }
  }

  for (const item of Array.from(data.items)) {
    if (item.kind === "file") {
      const file = item.getAsFile();
      if (file && isImageFile(file)) {
        return { kind: "file", file };
      }
    }
    if (isImageMime(item.type)) {
      const file = item.getAsFile();
      if (file) {
        return { kind: "file", file };
      }
    }
  }

  const html = data.getData("text/html");
  if (html) {
    const fromHtml = readImageFromHtml(html);
    if (fromHtml) return fromHtml;
  }

  return null;
}

/** Finds the first image in a dropped or pasted file list. */
export function extractImageFileFromFileList(files: FileList | File[]): File | null {
  for (const file of Array.from(files)) {
    if (isImageFile(file)) {
      return file;
    }
  }
  return null;
}
