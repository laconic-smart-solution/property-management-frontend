import { useEffect, useMemo, useState } from "react";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { createDocumentApis, extractStoredFileName } from "@repo/document-manager";
import { cn } from "@repo/ui";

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
 * JWT-protected Lily / file API assets cannot use raw {@code <img src>}. Loads via
 * {@link createDocumentApis} {@code downloadFileBlob} like {@link ExploreUnitImageFromStoredKey} / unit gallery.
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

    void documentApis
      .downloadFileBlob(storedKey)
      .then((blob) => {
        if (cancelled) return;
        created = URL.createObjectURL(blob);
        setObjectUrl(created);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [storedKey]);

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
