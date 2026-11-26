import { useEffect, useMemo, useState } from "react";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { createDocumentApis, extractStoredFileName } from "@repo/document-manager";
import { cn } from "@repo/ui";
import axios from "axios";

const documentApis = createDocumentApis({
  fileApiOrigin: appEnv.fileApiOrigin,
  docuApiOrigin: appEnv.docuApiOrigin,
  getAccessToken: () => getAccessToken() ?? undefined,
});

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string" && reader.result.startsWith("data:")) {
        resolve(reader.result);
        return;
      }
      reject(new Error("Could not encode image"));
    };
    reader.onerror = () => reject(reader.error ?? new Error("FileReader failed"));
    reader.readAsDataURL(blob);
  });
}

function assertImageBlob(blob: Blob): void {
  if (blob.type && blob.type.includes("application/json")) {
    throw new Error("File service returned JSON");
  }
}

/**
 * Download org/billing branding via file-service, with Lily image API fallback.
 * Returns a {@code data:} URL so plain {@code <img src>} works in the invoice editor.
 */
export async function resolveBrandingSourceToDataUrl(
  source: string,
): Promise<string | null> {
  const trimmed = source.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return trimmed;

  const storedKey =
    extractStoredFileName(trimmed) ||
    trimmed.replace(/^\/+/, "").replace(/^uploads\//, "");
  if (!storedKey) return null;

  try {
    const blob = await documentApis.downloadFileBlob(storedKey);
    assertImageBlob(blob);
    return await blobToDataUrl(blob);
  } catch {
    // fall through to Lily image API
  }

  try {
    const token = getAccessToken();
    const origin = (appEnv.lilyApiOrigin || "").replace(/\/$/, "");
    if (!origin) return null;
    const res = await axios.get(`${origin}/api/v1/image/file`, {
      params: { image: storedKey },
      responseType: "blob",
      timeout: 15000,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    const blob = res.data as Blob;
    assertImageBlob(blob);
    return await blobToDataUrl(blob);
  } catch {
    return null;
  }
}

export type LilyAuthenticatedFileImageProps = {
  /** File-service `relativePath`, `fileUrl`, or lily `?image=` / `?relativePath=` value. */
  source: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  minHeightClass?: string;
};

/**
 * JWT blob load for file-service images — plain {@code <img src>} returns 401.
 * Same approach as admin Billing branding previews.
 */
export function LilyAuthenticatedFileImage({
  source,
  alt,
  className,
  imgClassName,
  minHeightClass = "min-h-[120px]",
}: LilyAuthenticatedFileImageProps) {
  const [displaySrc, setDisplaySrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const trimmed = source?.trim() || "";
  const isDirectImage = trimmed.startsWith("blob:") || trimmed.startsWith("data:");

  const storedKey = useMemo(() => {
    if (!trimmed || isDirectImage) return null;
    const fromPath = extractStoredFileName(trimmed);
    return (fromPath && fromPath.length > 0 ? fromPath : trimmed) || null;
  }, [trimmed, isDirectImage]);

  useEffect(() => {
    if (isDirectImage) {
      setDisplaySrc(trimmed);
      setFailed(false);
      return;
    }
    if (storedKey == null) {
      setDisplaySrc(null);
      setFailed(false);
      return;
    }
    let cancelled = false;
    setDisplaySrc(null);
    setFailed(false);

    void resolveBrandingSourceToDataUrl(trimmed)
      .then((dataUrl) => {
        if (cancelled) return;
        if (!dataUrl) {
          setFailed(true);
          return;
        }
        setDisplaySrc(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [trimmed, storedKey, isDirectImage]);

  if (isDirectImage || displaySrc) {
    return (
      <div className={className}>
        <img
          src={displaySrc ?? trimmed}
          alt={alt}
          className={imgClassName}
          loading="lazy"
        />
      </div>
    );
  }

  if (storedKey == null) {
    return (
      <div
        className={cn(
          "flex items-center justify-center border border-dashed border-stone-200 bg-stone-50 text-xs text-stone-500",
          minHeightClass,
          className,
        )}
      >
        No image
      </div>
    );
  }

  if (failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center border border-stone-200 bg-stone-100 text-xs text-stone-500",
          minHeightClass,
          className,
        )}
      >
        Image unavailable
      </div>
    );
  }

  return (
    <div
      className={cn("w-full animate-pulse bg-stone-100", minHeightClass, className)}
      aria-hidden
    />
  );
}

/** Dropzone / live-preview helper for tax-invoice branding URLs. */
export function renderTaxInvoiceBrandingPreview(url: string) {
  return (
    <LilyAuthenticatedFileImage
      source={url}
      alt=""
      className="w-full flex items-center justify-center"
      imgClassName="mx-auto max-h-40 w-auto max-w-full rounded-md object-contain"
      minHeightClass="min-h-[80px]"
    />
  );
}
