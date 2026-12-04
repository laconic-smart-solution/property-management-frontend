import { useEffect, useMemo, useRef, useState } from "react";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { createDocumentApis, extractStoredFileName } from "@repo/document-manager";
import { Button, showToast } from "@repo/ui";
import {
  useMyProfile,
  useUpdateESignImage,
} from "@customer-app/shared/queries/customer-account.query";
import { uploadCustomerLilyImageFile } from "@customer-app/shared/api/customer-lily-image-client";

function CustomerESignPreview({ source }: { source: string }) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const documentApis = useMemo(
    () =>
      createDocumentApis({
        fileApiOrigin: appEnv.fileApiOrigin,
        docuApiOrigin: appEnv.docuApiOrigin,
        getAccessToken: () => getAccessToken() ?? undefined,
      }),
    [],
  );

  useEffect(() => {
    const key = extractStoredFileName(source) || source.trim();
    if (!key) {
      setObjectUrl(null);
      return;
    }
    let cancelled = false;
    let created: string | null = null;
    void documentApis
      .downloadFileBlob(key)
      .then((blob) => {
        if (cancelled || blob.type?.includes("application/json")) return;
        created = URL.createObjectURL(blob);
        setObjectUrl(created);
      })
      .catch(() => {
        if (!cancelled) setObjectUrl(null);
      });
    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [source, documentApis]);

  if (!objectUrl) {
    return (
      <div
        className="h-20 w-48 animate-pulse rounded-md border border-border bg-muted"
        aria-hidden
      />
    );
  }

  return (
    <img
      src={objectUrl}
      alt="Your saved signature"
      className="h-20 max-w-[220px] rounded-md border border-border bg-white object-contain p-1"
    />
  );
}

export function AccountESignTab() {
  const profileQuery = useMyProfile();
  const updateESign = useUpdateESignImage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const eSignUrl =
    profileQuery.data?.eSignImageUrl?.trim() ||
    (profileQuery.data as { ESignImageUrl?: string } | undefined)?.ESignImageUrl?.trim() ||
    "";
  const busy = uploading || updateESign.isPending;

  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
      <h2 className="text-base font-semibold text-foreground">E-signature</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Upload an image of your signature. It is saved to your account so it can be used on
        agreements that need your signature. Use a clear image on a plain background.
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        disabled={busy}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setUploading(true);
          try {
            const url = await uploadCustomerLilyImageFile(file, "user-profile/e-sign");
            await updateESign.mutateAsync(url);
            showToast.success({ title: "Signature saved" });
          } catch (err) {
            showToast.error({
              title: "Could not upload signature",
              description: err instanceof Error ? err.message : undefined,
            });
          } finally {
            setUploading(false);
            if (inputRef.current) inputRef.current.value = "";
          }
        }}
      />

      <div className="mt-6 flex flex-wrap items-center gap-4">
        {eSignUrl ? <CustomerESignPreview source={eSignUrl} /> : null}
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? "Uploading…" : eSignUrl ? "Replace signature" : "Upload signature"}
        </Button>
      </div>
    </section>
  );
}
