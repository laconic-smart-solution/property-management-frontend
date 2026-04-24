import { useEffect, useState } from "react";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { createDocumentApis } from "@repo/document-manager";
import { cn } from "@customer-app/lib/cn";

const documentApis = createDocumentApis({
  fileApiOrigin: appEnv.fileApiOrigin,
  docuApiOrigin: appEnv.docuApiOrigin,
  getAccessToken: () => getAccessToken() ?? undefined,
});

type ExploreUnitImageFromStoredKeyProps = {
  storedKey: string;
  alt: string;
  /** Wrapper (layout, rounded, overflow). */
  className?: string;
  /** Applied to the inner `img`. */
  imgClassName?: string;
};

/**
 * Lily / file API images are JWT-protected; plain {@code <img src={url}>} gets 401.
 * Loads bytes with the same authenticated client as the admin unit gallery, then shows a blob URL.
 */
export function ExploreUnitImageFromStoredKey({
  storedKey,
  alt,
  className,
  imgClassName,
}: ExploreUnitImageFromStoredKeyProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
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

  if (failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-muted text-xs text-muted-foreground",
          className,
        )}
      >
        Photo unavailable
      </div>
    );
  }

  if (!objectUrl) {
    return (
      <div
        className={cn("animate-pulse bg-muted", className)}
        aria-hidden
      />
    );
  }

  return (
    <div className={className}>
      <img
        src={objectUrl}
        alt={alt}
        className={imgClassName ?? "size-full object-cover"}
        loading="lazy"
      />
    </div>
  );
}
