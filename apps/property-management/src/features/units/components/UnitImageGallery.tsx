import { createDocumentApis, extractStoredFileName, type DocuDocumentDto } from "@repo/document-manager";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import {
  Button,
  ConfirmAlertModal,
  ErrorState,
  showToast,
} from "@repo/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  useCreatePrtyUnitImage,
  useDeletePrtyUnitImage,
  usePrtyUnitImagesPage,
  useUpdatePrtyUnitImage,
} from "@property-management/shared/queries/prty-unit-image.query";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import type { PrtyUnitImageDto } from "@property-management/shared/types/prty-api.types";

type UnitImageGalleryProps = {
  unitId: number;
  uploadedBy: string;
};

type UnitImageListItem = {
  image: PrtyUnitImageDto;
  document?: DocuDocumentDto;
  /** Storage key for lily `GET /api/v1/image/file?image=…` (from `extractStoredFileName(doc.filePath)`). */
  storedFileKey: string;
  sortOrder: number;
};

type GalleryAuthenticatedImageProps = {
  storedKey: string;
  alt: string;
  downloadBlob: (storedFileName: string) => Promise<Blob>;
};

/**
 * Lily image download is JWT-protected; plain {@code <img src={apiUrl}>} sends no Authorization and gets 401.
 * Loads bytes with the same client as DocumentManager downloads, then displays a blob URL.
 */
function GalleryAuthenticatedImage({ storedKey, alt, downloadBlob }: GalleryAuthenticatedImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let created: string | null = null;
    setObjectUrl(null);
    setFailed(false);

    void downloadBlob(storedKey)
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
  }, [storedKey, downloadBlob]);

  if (failed) {
    return (
      <div className="flex h-40 items-center justify-center bg-stone-100 text-xs text-stone-500">
        Could not load image
      </div>
    );
  }

  if (!objectUrl) {
    return <div className="h-40 animate-pulse rounded-none bg-stone-100" aria-hidden />;
  }

  return (
    <img src={objectUrl} alt={alt} className="h-auto w-full bg-stone-100 object-cover" loading="lazy" />
  );
}

export function UnitImageGallery({ unitId, uploadedBy }: UnitImageGalleryProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UnitImageListItem | null>(null);

  const documentApis = useMemo(
    () =>
      createDocumentApis({
        fileApiOrigin: appEnv.fileApiOrigin,
        docuApiOrigin: appEnv.docuApiOrigin,
        getAccessToken: () => getAccessToken() ?? undefined,
      }),
    [],
  );

  const unitImagesBody = useMemo(
    () => ({
      pageNumber: 1,
      pageSize: 500,
      sortBy: "sortOrder",
      sortOrder: "ASC" as const,
      filter: { unitId },
    }),
    [unitId],
  );

  const unitImagesQuery = usePrtyUnitImagesPage(unitImagesBody, {
    enabled: Number.isFinite(unitId) && unitId > 0,
  });

  const unitDocumentsQuery = useQuery({
    queryKey: [...prtyKeys.unitImages.byUnit(unitId), "documents"],
    queryFn: async () => {
      const [unitImageDocs, legacyUnitDocs] = await Promise.all([
        documentApis.listDocuments("UNIT_IMAGE", unitId),
        documentApis.listDocuments("UNIT", unitId),
      ]);
      const merged = [...unitImageDocs, ...legacyUnitDocs];
      const byId = new Map<number, DocuDocumentDto>();
      for (const doc of merged) {
        if (doc.id != null && !byId.has(doc.id)) {
          byId.set(doc.id, doc);
        }
      }
      return Array.from(byId.values());
    },
    enabled: Number.isFinite(unitId) && unitId > 0,
  });

  const createImageMutation = useCreatePrtyUnitImage();
  const updateImageMutation = useUpdatePrtyUnitImage();
  const deleteImageMutation = useDeletePrtyUnitImage();

  const uploadingMutation = useMutation({
    mutationFn: async (files: File[]) => {
      const images = files.filter((f) => f.type.startsWith("image/"));
      if (images.length === 0) {
        throw new Error("Please select image files only.");
      }

      const maxOrder = (unitImagesQuery.data?.data ?? []).reduce(
        (acc, image) => Math.max(acc, image.sortOrder ?? 0),
        0,
      );
      let nextSortOrder = maxOrder + 1;

      for (const file of images) {
        const uploadData = await documentApis.uploadFile(file);
        await createImageMutation.mutateAsync({
          unitId,
          sortOrder: nextSortOrder++,
          document: {
            documentType: "PHOTO",
            fileName: uploadData.originalFileName || file.name,
            filePath: uploadData.relativePath || uploadData.fileUrl,
            fileSize: file.size,
            mimeType: file.type || "application/octet-stream",
            uploadedBy: uploadedBy.trim() || "system",
          },
        });
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: prtyKeys.unitImages.byUnit(unitId) }),
        queryClient.invalidateQueries({
          queryKey: [...prtyKeys.unitImages.byUnit(unitId), "documents"],
        }),
      ]);
      showToast.success({ title: "Images uploaded" });
    },
    onError: (error: unknown) => {
      const message =
        error instanceof Error ? error.message : "Could not upload unit images.";
      showToast.error({ title: "Upload failed", description: message });
    },
  });

  const galleryItems = useMemo((): UnitImageListItem[] => {
    const docsById = new Map<number, DocuDocumentDto>();
    for (const doc of unitDocumentsQuery.data ?? []) {
      if (doc.id != null) docsById.set(doc.id, doc);
    }

    const images = unitImagesQuery.data?.data ?? [];
    return [...images]
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((image, index) => {
        const doc = image.docuDocumentId ? docsById.get(image.docuDocumentId) : undefined;
        const storedFileKey = doc?.filePath ? extractStoredFileName(doc.filePath) : "";
        return {
          image,
          document: doc,
          storedFileKey,
          sortOrder: image.sortOrder ?? index + 1,
        };
      });
  }, [unitDocumentsQuery.data, unitImagesQuery.data?.data]);

  async function handleReorder(sourceId: number, targetId: number) {
    if (sourceId === targetId || updateImageMutation.isPending) return;
    const ordered = [...galleryItems];
    const sourceIndex = ordered.findIndex((item) => item.image.id === sourceId);
    const targetIndex = ordered.findIndex((item) => item.image.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0) return;

    const [moved] = ordered.splice(sourceIndex, 1);
    ordered.splice(targetIndex, 0, moved);

    const updates = ordered.filter((item, index) => item.sortOrder !== index + 1);
    for (let i = 0; i < updates.length; i += 1) {
      const item = updates[i];
      if (item.image.id == null) continue;
      await updateImageMutation.mutateAsync({
        id: item.image.id,
        body: {
          unitId,
          docuDocumentId: item.image.docuDocumentId,
          sortOrder: ordered.findIndex((row) => row.image.id === item.image.id) + 1,
        },
      });
    }

    await queryClient.invalidateQueries({ queryKey: prtyKeys.unitImages.byUnit(unitId) });
    showToast.success({ title: "Image order updated" });
  }

  const isBusy =
    uploadingMutation.isPending ||
    updateImageMutation.isPending ||
    deleteImageMutation.isPending;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-stone-900">Unit image gallery</h3>
          <p className="mt-1 text-xs text-stone-500">
            Upload supports multi-select but files are processed one by one. Drag an
            image card to reorder display order.
          </p>
        </div>
        <Button
          type="button"
          className="bg-[#E7AE59] text-white hover:bg-[#D49A42]"
          onClick={() => fileInputRef.current?.click()}
          disabled={isBusy}
        >
          <ImagePlus className="mr-2 size-4" />
          Upload images
        </Button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          if (files.length > 0) {
            void uploadingMutation.mutateAsync(files);
          }
          event.target.value = "";
        }}
      />

      {unitImagesQuery.isPending ? (
        <div className="columns-1 gap-3 sm:columns-2 lg:columns-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="mb-3 h-48 break-inside-avoid rounded-xl bg-stone-100"
            />
          ))}
        </div>
      ) : null}

      {(unitImagesQuery.isError || unitDocumentsQuery.isError) && !unitImagesQuery.isPending ? (
        <ErrorState
          title="Could not load gallery"
          description="Please try again."
          onRetry={() => {
            void unitImagesQuery.refetch();
            void unitDocumentsQuery.refetch();
          }}
        />
      ) : null}

      {!unitImagesQuery.isPending && !unitImagesQuery.isError && galleryItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 px-4 py-10 text-center">
          <p className="text-sm font-medium text-stone-700">No unit images yet</p>
          <p className="mt-1 text-xs text-stone-500">
            Add photos to build a visual gallery for this unit.
          </p>
        </div>
      ) : null}

      {!unitImagesQuery.isPending && !unitImagesQuery.isError && galleryItems.length > 0 ? (
        <div className="columns-1 gap-3 sm:columns-2 lg:columns-4">
          {galleryItems.map((item) => (
            <article
              key={item.image.id}
              className="group relative mb-3 break-inside-avoid overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm"
              draggable={item.image.id != null && !isBusy}
              onDragStart={() => setDraggingId(item.image.id ?? null)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (draggingId == null || item.image.id == null) return;
                void handleReorder(draggingId, item.image.id);
                setDraggingId(null);
              }}
              onDragEnd={() => setDraggingId(null)}
            >
              {item.storedFileKey ? (
                <GalleryAuthenticatedImage
                  storedKey={item.storedFileKey}
                  alt={item.document?.fileName ?? "Unit image"}
                  downloadBlob={documentApis.downloadFileBlob}
                />
              ) : (
                <div className="flex h-40 items-center justify-center bg-stone-100 text-xs text-stone-500">
                  Image preview unavailable
                </div>
              )}
              <div className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">
                #{item.sortOrder}
              </div>
              <div className="absolute right-2 top-2 flex gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                <button
                  type="button"
                  className="rounded-md bg-black/60 p-1.5 text-white hover:bg-black/75"
                  onClick={() => setDeleteTarget(item)}
                  disabled={isBusy}
                  aria-label="Delete image"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
              <div className="border-t border-stone-100 px-3 py-2">
                <p className="truncate text-xs font-medium text-stone-700">
                  {item.document?.fileName ?? "Untitled image"}
                </p>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      <ConfirmAlertModal
        open={deleteTarget != null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete image?"
        description={
          deleteTarget
            ? `This will remove “${deleteTarget.document?.fileName ?? "this image"}” from the gallery.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        pending={deleteImageMutation.isPending}
        onConfirm={async () => {
          const id = deleteTarget?.image.id;
          if (id == null) return;
          await deleteImageMutation.mutateAsync(id);
          setDeleteTarget(null);
          await queryClient.invalidateQueries({
            queryKey: prtyKeys.unitImages.byUnit(unitId),
          });
        }}
      />
    </div>
  );
}
