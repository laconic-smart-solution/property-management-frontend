import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Skeleton,
  cn,
} from "@repo/ui";
import { ExploreUnitImageFromStoredKey, preloadExploreUnitImage } from "@customer-app/features/explore/components/ExploreUnitImageFromStoredKey";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";

function placeholderSurfaceClass(previewImgClassName: string): string {
  return previewImgClassName
    .replace(/\bobject-\S+/g, "")
    .replace(/\btransition-\S+/g, "")
    .replace(/\bgroup-hover:\S+/g, "")
    .replace(/\bduration-\S+/g, "")
    .trim();
}

export type UnitImageHeroVariant = "card" | "gallery";

type UnitImageHeroDialogProps = {
  /** Lily stored file keys (not public URLs) — each is loaded with JWT like the admin unit gallery. */
  imageStoredKeys: string[];
  spaceTitle: string;
  /** When true, shows a skeleton instead of the hero (e.g. images query loading). */
  isLoading?: boolean;
  className?: string;
  /** Classes on the clickable hero wrapper (e.g. rounded-2xl vs rounded-xl). Card variant only. */
  wrapperClassName?: string;
  /** Classes on the preview &lt;img&gt; (height, aspect, object-fit). Card variant only. */
  previewImgClassName?: string;
  /** Optional skeleton shape when `isLoading` (defaults from preview or h-48). Card variant only. */
  skeletonClassName?: string;
  /**
   * `gallery` — detail-style viewer: dark stage, letterboxed main image, arrows, thumbnails.
   * `card` — compact cover + optional full-screen dialog (e.g. booking sidebar).
   */
  variant?: UnitImageHeroVariant;
};

/**
 * Unit photos: either a cinematic inline gallery (`variant="gallery"`) or a card + dialog (`card`).
 */
export function UnitImageHeroDialog({
  imageStoredKeys,
  spaceTitle,
  isLoading = false,
  className,
  wrapperClassName,
  previewImgClassName = "h-48 w-full object-cover transition-transform duration-200 group-hover:scale-[1.01]",
  skeletonClassName,
  variant = "card",
}: UnitImageHeroDialogProps) {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [imageViewerOpen, setImageViewerOpen] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);

  const keysKey = imageStoredKeys.join("|");
  useEffect(() => {
    setSelectedImageIndex(0);
  }, [keysKey]);

  useEffect(() => {
    for (const key of imageStoredKeys) {
      void preloadExploreUnitImage(key);
    }
    // keysKey is the stable identity of the file list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keysKey]);

  const selectedStoredKey = imageStoredKeys[selectedImageIndex];
  const hasImages = imageStoredKeys.length > 0;
  const count = imageStoredKeys.length;

  const showPrevImage = useCallback(() => {
    if (!hasImages) return;
    setSelectedImageIndex(
      (prev) => (prev - 1 + imageStoredKeys.length) % imageStoredKeys.length,
    );
  }, [hasImages, imageStoredKeys.length]);

  const showNextImage = useCallback(() => {
    if (!hasImages) return;
    setSelectedImageIndex((prev) => (prev + 1) % imageStoredKeys.length);
  }, [hasImages, imageStoredKeys.length]);

  useEffect(() => {
    if (variant !== "gallery") return;
    const el = galleryRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        showPrevImage();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        showNextImage();
      }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [variant, showPrevImage, showNextImage]);

  if (isLoading && !hasImages) {
    if (variant === "gallery") {
      return (
        <Skeleton
          className={cn(
            "w-full overflow-hidden rounded-2xl border border-border bg-muted/40",
            "min-h-[320px] md:min-h-[380px]",
            className,
          )}
        />
      );
    }
    return (
      <Skeleton
        className={cn(
          "w-full rounded-xl border border-border bg-muted/50",
          skeletonClassName ??
            (previewImgClassName.includes("aspect")
              ? previewImgClassName
              : "h-48 min-h-48 w-full"),
          className,
        )}
      />
    );
  }

  if (variant === "gallery") {
    return (
      <div
        ref={galleryRef}
        tabIndex={0}
        className={cn(
          "overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-primary",
          className,
        )}
        aria-label={`${spaceTitle} photo gallery`}
      >
        <div className="relative flex min-h-[min(56vh,420px)] items-center justify-center overflow-hidden bg-muted/25 md:min-h-[min(60vh,480px)]">
          {selectedStoredKey ? (
            <ExploreUnitImageFromStoredKey
              key={selectedStoredKey}
              storedKey={selectedStoredKey}
              alt={`${spaceTitle} — photo ${selectedImageIndex + 1} of ${count}`}
              className="flex max-h-[min(56vh,520px)] w-full justify-center"
              imgClassName="max-h-[min(56vh,520px)] w-full object-contain motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-300"
            />
          ) : (
            <div className="flex w-full items-center justify-center py-16">
              <SpacePhotoPlaceholder className="h-40 max-w-md rounded-xl" title={spaceTitle} />
            </div>
          )}

          {hasImages ? (
            <div className="absolute right-3 top-3 md:right-4 md:top-4">
              <span
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background/95 px-3 py-1.5 text-sm font-medium text-foreground shadow-sm backdrop-blur-sm"
                role="status"
              >
                <Camera className="size-4 shrink-0 text-muted-foreground" />
                View {count} {count === 1 ? "photo" : "photos"}
              </span>
            </div>
          ) : null}

          {hasImages && count > 1 ? (
            <>
              <button
                type="button"
                onClick={showPrevImage}
                className="absolute left-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-md backdrop-blur-sm transition-colors hover:bg-muted md:left-4 md:size-12"
                aria-label="Previous photo"
              >
                <ChevronLeft className="size-6 md:size-7" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={showNextImage}
                className="absolute right-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-md backdrop-blur-sm transition-colors hover:bg-muted md:right-4 md:size-12"
                aria-label="Next photo"
              >
                <ChevronRight className="size-6 md:size-7" strokeWidth={2} />
              </button>
            </>
          ) : null}
        </div>

        {hasImages ? (
          <div className="border-t border-border bg-muted/30 px-2 py-3 md:px-3">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {imageStoredKeys.map((storedKey, i) => {
                const active = i === selectedImageIndex;
                return (
                  <button
                    key={`${storedKey}-${i}`}
                    type="button"
                    onClick={() => setSelectedImageIndex(i)}
                    className={cn(
                      "relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition-[opacity,box-shadow] md:h-18 md:w-28",
                      active
                        ? "border-primary opacity-100 shadow-md ring-2 ring-primary/20"
                        : "border-border/50 opacity-80 hover:border-border hover:opacity-100",
                    )}
                    aria-label={`Show photo ${i + 1}`}
                    aria-current={active ? "true" : undefined}
                  >
                    <ExploreUnitImageFromStoredKey
                      storedKey={storedKey}
                      alt=""
                      className="size-full"
                      imgClassName="size-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!hasImages) return;
          setImageViewerOpen(true);
        }}
        className={cn(
          "group relative block w-full overflow-hidden rounded-2xl",
          wrapperClassName,
          className,
        )}
        aria-label={
          hasImages ? `View ${imageStoredKeys.length} photos` : "No photos available"
        }
      >
        {selectedStoredKey ? (
          <ExploreUnitImageFromStoredKey
            storedKey={selectedStoredKey}
            alt={`${spaceTitle} preview`}
            className="block size-full min-h-0"
            imgClassName={previewImgClassName}
          />
        ) : (
          <SpacePhotoPlaceholder
            className={cn("w-full", placeholderSurfaceClass(previewImgClassName))}
            title={spaceTitle}
          />
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/35 text-white">
          <span className="rounded-full bg-black/45 px-3 py-1 text-sm font-semibold">
            {hasImages ? `${imageStoredKeys.length} photos` : "No photos"}
          </span>
        </div>
      </button>

      <Dialog open={imageViewerOpen} onOpenChange={setImageViewerOpen}>
        <DialogContent className="w-[min(96vw,920px)] border-none bg-black p-0 text-white">
          <DialogHeader className="sr-only">
            <DialogTitle>{spaceTitle} images</DialogTitle>
          </DialogHeader>
          <div className="relative">
            {selectedStoredKey ? (
              <ExploreUnitImageFromStoredKey
                storedKey={selectedStoredKey}
                alt={`${spaceTitle} image ${selectedImageIndex + 1}`}
                className="flex max-h-[82vh] w-full justify-center"
                imgClassName="max-h-[82vh] w-full object-contain"
              />
            ) : (
              <div className="flex h-[60vh] items-center justify-center">
                <SpacePhotoPlaceholder className="h-48 w-80 rounded-xl" title={spaceTitle} />
              </div>
            )}

            {hasImages && imageStoredKeys.length > 1 ? (
              <>
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  className="absolute left-3 top-1/2 -translate-y-1/2"
                  onClick={showPrevImage}
                >
                  <ChevronLeft className="size-5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  onClick={showNextImage}
                >
                  <ChevronRight className="size-5" />
                </Button>
              </>
            ) : null}

            {hasImages ? (
              <p className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs font-medium">
                {selectedImageIndex + 1} / {imageStoredKeys.length}
              </p>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
