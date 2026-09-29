import { useEffect, useState } from "react";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { createDocumentApis } from "@repo/document-manager";
import { cn } from "@customer-app/lib/cn";
import { SpacePhotoPlaceholder } from "./SpacePhotoPlaceholder";

const documentApis = createDocumentApis({
  fileApiOrigin: appEnv.fileApiOrigin,
  docuApiOrigin: appEnv.docuApiOrigin,
  getAccessToken: () => getAccessToken() ?? undefined,
});

const blobUrlCache = new Map<string, string>();
const blobPromiseCache = new Map<string, Promise<string>>();

/** Session cache so galleries can switch photos without re-downloading. */
export function preloadExploreUnitImage(storedKey: string): Promise<string> {
  const cached = blobUrlCache.get(storedKey);
  if (cached) return Promise.resolve(cached);
  let pending = blobPromiseCache.get(storedKey);
  if (!pending) {
    pending = documentApis
      .downloadFileBlob(storedKey)
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        blobUrlCache.set(storedKey, url);
        return url;
      })
      .catch((err) => {
        blobPromiseCache.delete(storedKey);
        throw err;
      });
    blobPromiseCache.set(storedKey, pending);
  }
  return pending;
}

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
  const [objectUrl, setObjectUrl] = useState<string | null>(
    () => blobUrlCache.get(storedKey) ?? null,
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const cached = blobUrlCache.get(storedKey);
    if (cached) {
      setObjectUrl(cached);
      setFailed(false);
      return;
    }

    setObjectUrl(null);
    setFailed(false);

    void preloadExploreUnitImage(storedKey)
      .then((url) => {
        if (!cancelled) setObjectUrl(url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [storedKey]);

  if (failed) {
    return <SpacePhotoPlaceholder className={className} title={alt} />;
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
