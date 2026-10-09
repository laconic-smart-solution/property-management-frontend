import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Camera, ChevronLeft, ChevronRight, Images } from "lucide-react";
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
   * `gallery` — listing-style mosaic (large left + 2×2 tiles) with lightbox.
   * `card` — compact cover + optional full-screen dialog (e.g. booking sidebar).
   */
  variant?: UnitImageHeroVariant;
};

function MosaicTile({
  storedKey,
  alt,
  onClick,
  overlay,
  className,
}: {
  storedKey: string;
  alt: string;
  onClick: () => void;
  overlay?: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative min-h-0 overflow-hidden rounded-xl bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        className,
      )}
    >
      <ExploreUnitImageFromStoredKey
        storedKey={storedKey}
        alt={alt}
        className="size-full"
        imgClassName="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
      {overlay}
    </button>
  );
}

function mosaicShellClass(count: number): string {
  if (count <= 1) return "grid-cols-1";
  if (count === 2) return "grid-cols-2";
  return "grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]";
}

function PhotoLightbox({
  open,
  onOpenChange,
  spaceTitle,
  imageStoredKeys,
  selectedImageIndex,
  selectedStoredKey,
  showPrevImage,
  showNextImage,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spaceTitle: string;
  imageStoredKeys: string[];
  selectedImageIndex: number;
  selectedStoredKey: string | undefined;
  showPrevImage: () => void;
  showNextImage: () => void;
}) {
  const hasImages = imageStoredKeys.length > 0;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
  );
}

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

  const keysKey = imageStoredKeys.join("|");
  useEffect(() => {
    setSelectedImageIndex(0);
  }, [keysKey]);

  useEffect(() => {
    for (const key of imageStoredKeys) {
      void preloadExploreUnitImage(key);
    }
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

  function openAt(index: number) {
    if (!hasImages) return;
    setSelectedImageIndex(index);
    setImageViewerOpen(true);
  }

  if (isLoading && !hasImages) {
    if (variant === "gallery") {
      return (
        <Skeleton
          className={cn(
            "h-[240px] w-full rounded-2xl sm:h-[320px] lg:h-[420px]",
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
    const sideKeys =
      count >= 5
        ? imageStoredKeys.slice(1, 5)
        : imageStoredKeys.slice(1);
    const showViewAllOnLast = count > 5;

    return (
      <>
        <div
          className={cn(
            "grid h-[240px] gap-2 sm:h-[320px] lg:h-[420px]",
            mosaicShellClass(count),
            className,
          )}
          aria-label={`${spaceTitle} photo gallery`}
        >
          {count === 0 ? (
            <SpacePhotoPlaceholder
              className="size-full rounded-2xl"
              title={spaceTitle}
            />
          ) : (
            <MosaicTile
              storedKey={imageStoredKeys[0]!}
              alt={`${spaceTitle} — main photo`}
              onClick={() => openAt(0)}
              className={cn(
                "rounded-2xl",
                count >= 3 && "lg:row-span-2",
              )}
              overlay={
                hasImages && count > 1 ? (
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm lg:hidden">
                    <Camera className="size-3.5" />
                    {count} photos
                  </span>
                ) : null
              }
            />
          )}

          {count === 2 && imageStoredKeys[1] ? (
            <MosaicTile
              storedKey={imageStoredKeys[1]}
              alt={`${spaceTitle} — photo 2`}
              onClick={() => openAt(1)}
              className="rounded-2xl"
            />
          ) : null}

          {count >= 3 ? (
            <div
              className={cn(
                "hidden min-h-0 gap-2 lg:grid lg:row-span-2",
                count === 3 && "grid-rows-2",
                count === 4 && "grid-rows-2",
                count >= 5 && "grid-cols-2 grid-rows-2",
              )}
            >
              {count === 4 ? (
                <>
                  <MosaicTile
                    storedKey={imageStoredKeys[1]!}
                    alt={`${spaceTitle} — photo 2`}
                    onClick={() => openAt(1)}
                  />
                  <div className="grid min-h-0 grid-cols-2 gap-2">
                    <MosaicTile
                      storedKey={imageStoredKeys[2]!}
                      alt={`${spaceTitle} — photo 3`}
                      onClick={() => openAt(2)}
                    />
                    <MosaicTile
                      storedKey={imageStoredKeys[3]!}
                      alt={`${spaceTitle} — photo 4`}
                      onClick={() => openAt(3)}
                    />
                  </div>
                </>
              ) : (
                sideKeys.map((key, i) => {
                  const index = i + 1;
                  const isLast = i === sideKeys.length - 1;
                  return (
                    <MosaicTile
                      key={`${key}-${index}`}
                      storedKey={key}
                      alt={`${spaceTitle} — photo ${index + 1}`}
                      onClick={() => openAt(index)}
                      overlay={
                        showViewAllOnLast && isLast ? (
                          <span className="absolute inset-0 flex items-center justify-center bg-black/45">
                            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm font-medium text-stone-900 shadow-sm">
                              <Images className="size-4" />
                              View all photos
                            </span>
                          </span>
                        ) : null
                      }
                    />
                  );
                })
              )}
            </div>
          ) : null}
        </div>

        {hasImages && count > 1 ? (
          <button
            type="button"
            onClick={() => openAt(0)}
            className="mt-2 inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground lg:hidden"
          >
            <Images className="size-4" />
            View all {count} photos
          </button>
        ) : null}

        <PhotoLightbox
          open={imageViewerOpen}
          onOpenChange={setImageViewerOpen}
          spaceTitle={spaceTitle}
          imageStoredKeys={imageStoredKeys}
          selectedImageIndex={selectedImageIndex}
          selectedStoredKey={selectedStoredKey}
          showPrevImage={showPrevImage}
          showNextImage={showNextImage}
        />
      </>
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

      <PhotoLightbox
        open={imageViewerOpen}
        onOpenChange={setImageViewerOpen}
        spaceTitle={spaceTitle}
        imageStoredKeys={imageStoredKeys}
        selectedImageIndex={selectedImageIndex}
        selectedStoredKey={selectedStoredKey}
        showPrevImage={showPrevImage}
        showNextImage={showNextImage}
      />
    </>
  );
}
