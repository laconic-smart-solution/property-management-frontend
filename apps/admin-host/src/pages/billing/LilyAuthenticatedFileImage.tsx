import { useEffect, useMemo, useState } from "react";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { createDocumentApis, extractStoredFileName } from "@repo/document-manager";
import { cn } from "@repo/ui";
import { lilyImageClient } from "../../shared/api/lily-image-client";

const documentApis = createDocumentApis({
  fileApiOrigin: appEnv.fileApiOrigin,
  docuApiOrigin: appEnv.docuApiOrigin,
  getAccessToken: () => getAccessToken() ?? undefined,
});

export type LilyAuthenticatedFileImageProps = {
  /** Lily file URL, `?image=…` / `?relativePath=…`, or storage key (same as unit images / {@link TaxInvoiceImageNote.imageUrl}). */
  source: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  /** Min height for loading / error shells (invoice layout uses small logos). */
  minHeightClass?: string;
};

/**
 * Loads images from Lily backend or file API with JWT auth and object URL creation.
 */
export function LilyAuthenticatedFileImage({
  source,
  alt,
  className,
  imgClassName,
  minHeightClass = "min-h-[120px]",
}: LilyAuthenticatedFileImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const trimmed = source?.trim() || "";
  const isDirectImage = trimmed.startsWith("blob:") || trimmed.startsWith("data:");

  const storedKey = useMemo(() => {
    if (!trimmed || isDirectImage) return null;
    const fromPath = extractStoredFileName(trimmed);
    return (fromPath && fromPath.length > 0 ? fromPath : trimmed) || null;
  }, [trimmed, isDirectImage]);

  useEffect(() => {
    if (isDirectImage || storedKey == null) {
      setObjectUrl(null);
      setFailed(false);
      return;
    }
    let cancelled = false;
    let created: string | null = null;
    setObjectUrl(null);
    setFailed(false);

    async function loadImage() {
      // 1. Try Lily backend image endpoint (handles local fallback storage & Lily uploads)
      try {
        const urlToFetch =
          trimmed.includes("/api/v1/image/file") || trimmed.includes("/image/file")
            ? trimmed
            : `/image/file?image=${encodeURIComponent(storedKey!)}`;
        const res = await lilyImageClient.get<Blob>(urlToFetch, { responseType: "blob" });
        if (cancelled) return;
        created = URL.createObjectURL(res.data);
        setObjectUrl(created);
        return;
      } catch {
        // Lily backend endpoint failed; proceed to fallback
      }

      // 2. Fallback to external documentApis
      try {
        const blob = await documentApis.downloadFileBlob(storedKey!);
        if (cancelled) return;
        created = URL.createObjectURL(blob);
        setObjectUrl(created);
      } catch {
        if (!cancelled) setFailed(true);
      }
    }

    void loadImage();

    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [storedKey, trimmed, isDirectImage]);

  if (isDirectImage) {
    return (
      <div className={className}>
        <img
          src={trimmed}
          alt={alt}
          className={imgClassName}
          loading="lazy"
        />
      </div>
    );
  }

  if (storedKey == null) {
    return null;
  }

  if (failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center border-stone-200 bg-stone-100 text-xs text-stone-500",
          minHeightClass,
          className,
        )}
      >
        Image unavailable
      </div>
    );
  }

  if (!objectUrl) {
    return (
      <div
        className={cn("w-full animate-pulse bg-stone-100", minHeightClass, className)}
        aria-hidden
      />
    );
  }

  return (
    <div className={className}>
      <img
        src={objectUrl}
        alt={alt}
        className={imgClassName}
        loading="lazy"
      />
    </div>
  );
}
