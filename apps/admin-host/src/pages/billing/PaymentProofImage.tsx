import { useEffect, useMemo, useState } from "react";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { createDocumentApis, extractStoredFileName } from "@repo/document-manager";
import { cn } from "@repo/ui";

/** Same authenticated file download as unit images: `createDocumentApis().downloadFileBlob`. */
const documentApis = createDocumentApis({
  fileApiOrigin: appEnv.fileApiOrigin,
  docuApiOrigin: appEnv.docuApiOrigin,
  getAccessToken: () => getAccessToken() ?? undefined,
});

type PaymentProofImageProps = {
  /** Raw `fileUrl` / `filePath` from tax-invoice image-note (full URL, `?image=…`, or storage key). */
  imageUrl: string;
  /** Outer wrapper (layout). */
  className?: string;
  /** Inner `img` (defaults match proof preview: contained, max height). */
  imgClassName?: string;
};

/** Blob display for payment proof — mirrors `ExploreUnitImageFromStoredKey` (customer) / unit gallery pattern. */
export function PaymentProofImage({
  imageUrl,
  className,
  imgClassName,
}: PaymentProofImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const storedKey = useMemo(() => {
    const t = imageUrl.trim();
    if (!t) return null;
    const fromPath = extractStoredFileName(t);
    return (fromPath && fromPath.length > 0 ? fromPath : t) || null;
  }, [imageUrl]);

  useEffect(() => {
    if (storedKey == null) {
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

  if (storedKey == null) {
    return null;
  }

  if (failed) {
    return (
      <div
        className={cn(
          "flex min-h-[120px] items-center justify-center border-b border-stone-200 bg-stone-100 text-xs text-stone-500",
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
        className={cn(
          "min-h-[120px] w-full animate-pulse bg-stone-100",
          className,
        )}
        aria-hidden
      />
    );
  }

  return (
    <div className={className}>
      <img
        src={objectUrl}
        alt="Payment proof"
        className={
          imgClassName ?? "max-h-56 w-full object-contain bg-stone-50"
        }
        loading="lazy"
      />
    </div>
  );
}
