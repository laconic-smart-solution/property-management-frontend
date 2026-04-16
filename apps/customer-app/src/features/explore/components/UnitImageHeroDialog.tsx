import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Skeleton,
  cn,
} from "@repo/ui";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";

function placeholderSurfaceClass(previewImgClassName: string): string {
  return previewImgClassName
    .replace(/\bobject-\S+/g, "")
    .replace(/\btransition-\S+/g, "")
    .replace(/\bgroup-hover:\S+/g, "")
    .replace(/\bduration-\S+/g, "")
    .trim();
}

type UnitImageHeroDialogProps = {
  imageUrls: string[];
  spaceTitle: string;
  /** When true, shows a skeleton instead of the hero (e.g. images query loading). */
  isLoading?: boolean;
  className?: string;
  /** Classes on the clickable hero wrapper (e.g. rounded-2xl vs rounded-xl). */
  wrapperClassName?: string;
  /** Classes on the preview &lt;img&gt; (height, aspect, object-fit). */
  previewImgClassName?: string;
  /** Optional skeleton shape when `isLoading` (defaults from preview or h-48). */
  skeletonClassName?: string;
};

/**
 * Hero image with photo count overlay + full-screen dialog viewer (prev/next),
 * matching `SpaceDetailPage` behaviour.
 */
export function UnitImageHeroDialog({
  imageUrls,
  spaceTitle,
  isLoading = false,
  className,
  wrapperClassName,
  previewImgClassName = "h-48 w-full object-cover transition-transform duration-200 group-hover:scale-[1.01]",
  skeletonClassName,
}: UnitImageHeroDialogProps) {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [imageViewerOpen, setImageViewerOpen] = useState(false);

  const urlsKey = imageUrls.join("|");
  useEffect(() => {
    setSelectedImageIndex(0);
    setImageViewerOpen(false);
  }, [urlsKey, spaceTitle]);

  const selectedImageUrl = imageUrls[selectedImageIndex];
  const hasImages = imageUrls.length > 0;

  function showPrevImage() {
    if (!hasImages) return;
    setSelectedImageIndex(
      (prev) => (prev - 1 + imageUrls.length) % imageUrls.length,
    );
  }

  function showNextImage() {
    if (!hasImages) return;
    setSelectedImageIndex((prev) => (prev + 1) % imageUrls.length);
  }

  if (isLoading) {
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
          hasImages ? `View ${imageUrls.length} photos` : "No photos available"
        }
      >
        {selectedImageUrl ? (
          <img
            src={selectedImageUrl}
            alt={`${spaceTitle} preview`}
            className={previewImgClassName}
            loading="lazy"
          />
        ) : (
          <SpacePhotoPlaceholder
            className={cn("w-full", placeholderSurfaceClass(previewImgClassName))}
          />
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/35 text-white">
          <span className="rounded-full bg-black/45 px-3 py-1 text-sm font-semibold">
            {hasImages ? `${imageUrls.length} photos` : "No photos"}
          </span>
        </div>
      </button>

      <Dialog open={imageViewerOpen} onOpenChange={setImageViewerOpen}>
        <DialogContent className="w-[min(96vw,920px)] border-none bg-black p-0 text-white">
          <DialogHeader className="sr-only">
            <DialogTitle>{spaceTitle} images</DialogTitle>
          </DialogHeader>
          <div className="relative">
            {selectedImageUrl ? (
              <img
                src={selectedImageUrl}
                alt={`${spaceTitle} image ${selectedImageIndex + 1}`}
                className="max-h-[82vh] w-full object-contain"
              />
            ) : (
              <div className="flex h-[60vh] items-center justify-center">
                <SpacePhotoPlaceholder className="h-48 w-80 rounded-xl" />
              </div>
            )}

            {hasImages && imageUrls.length > 1 ? (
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
                {selectedImageIndex + 1} / {imageUrls.length}
              </p>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
