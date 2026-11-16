import { useEffect, useMemo, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { createDocumentApis, extractStoredFileName } from "@repo/document-manager";
import { Button, showToast } from "@repo/ui";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { toCustomerUserView } from "@customer-app/shared/lib/customer-user";
import {
  useMyProfile,
  useUpdateESignImage,
} from "@customer-app/shared/queries/customer-account.query";
import { uploadCustomerLilyImageFile } from "@customer-app/shared/api/customer-lily-image-client";
import { ChangeCredentialsDialog } from "@customer-app/features/account/components/ChangeCredentialsDialog";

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
        className="h-16 w-40 animate-pulse rounded-md border border-border bg-muted"
        aria-hidden
      />
    );
  }

  return (
    <img
      src={objectUrl}
      alt="E-sign"
      className="h-16 max-w-[180px] object-contain rounded-md border border-border bg-white p-1"
    />
  );
}

export function ProfileEditPage() {
  const session = useAuthSession();
  const user = toCustomerUserView(session);
  const profileQuery = useMyProfile();
  const updateESign = useUpdateESignImage();
  const eSignInputRef = useRef<HTMLInputElement>(null);
  const [uploadingESign, setUploadingESign] = useState(false);
  const [credentialsOpen, setCredentialsOpen] = useState(false);

  const email = profileQuery.data?.email ?? (user.email === "—" ? "" : user.email);
  const username = profileQuery.data?.username ?? "";
  const eSignUrl =
    profileQuery.data?.eSignImageUrl?.trim() ||
    (profileQuery.data as { ESignImageUrl?: string } | undefined)?.ESignImageUrl?.trim() ||
    "";

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="flex justify-center">
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.fullName}
            className="h-28 w-28 rounded-full object-cover"
          />
        ) : (
          <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-muted text-lg font-semibold">
            {user.initials}
            <button
              type="button"
              className="absolute inset-0 flex items-end justify-center rounded-full bg-black/40 pb-2 text-xs text-white opacity-0 transition-opacity hover:opacity-100"
            >
              Change photo
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="text-muted-foreground">First name</span>
          <input
            className="mt-1 w-full rounded-lg border border-border px-3 py-2"
            defaultValue={user.firstName}
          />
        </label>
        <label className="text-sm">
          <span className="text-muted-foreground">Last name</span>
          <input
            className="mt-1 w-full rounded-lg border border-border px-3 py-2"
            defaultValue={user.lastName}
          />
        </label>
      </div>

      <label className="block text-sm">
        <span className="text-muted-foreground">Phone</span>
        <input
          className="mt-1 w-full rounded-lg border border-border px-3 py-2"
          defaultValue={user.phone === "—" ? "" : user.phone}
          placeholder="+66 …"
        />
      </label>

      <section
        aria-labelledby="account-esign-heading"
        className="space-y-3 rounded-xl border border-border p-4"
      >
        <div>
          <h2
            id="account-esign-heading"
            className="text-sm font-semibold text-foreground"
          >
            E-sign
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Upload a signature image. Staff invoices use the signer&apos;s saved
            e-sign from their profile.
          </p>
        </div>
        <input
          ref={eSignInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          disabled={uploadingESign || updateESign.isPending}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setUploadingESign(true);
            try {
              const url = await uploadCustomerLilyImageFile(
                file,
                "user-profile/e-sign",
              );
              await updateESign.mutateAsync(url);
            } catch (err) {
              showToast.error({
                title: "Could not upload e-sign",
                description: err instanceof Error ? err.message : undefined,
              });
            } finally {
              setUploadingESign(false);
              if (eSignInputRef.current) eSignInputRef.current.value = "";
            }
          }}
        />
        {eSignUrl ? (
          <div className="flex items-center gap-3">
            <CustomerESignPreview source={eSignUrl} />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploadingESign || updateESign.isPending}
              onClick={() => eSignInputRef.current?.click()}
            >
              {uploadingESign ? "Uploading…" : "Change"}
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled={uploadingESign || updateESign.isPending}
            onClick={() => eSignInputRef.current?.click()}
          >
            {uploadingESign ? "Uploading…" : "Upload signature"}
          </Button>
        )}
      </section>

      <Button className="w-full">Save changes</Button>

      <section
        aria-labelledby="account-credentials-heading"
        className="space-y-3 rounded-xl border border-border p-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="account-credentials-heading"
              className="text-sm font-semibold text-foreground"
            >
              Login &amp; account
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Your sign-in email and username.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            onClick={() => setCredentialsOpen(true)}
          >
            <Pencil className="size-4" />
            Change
          </Button>
        </div>

        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Email</dt>
            <dd className="mt-0.5 truncate text-sm text-foreground">
              {email || "—"}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Username</dt>
            <dd className="mt-0.5 truncate text-sm text-foreground">
              {username || "—"}
            </dd>
          </div>
        </dl>
      </section>

      <ChangeCredentialsDialog
        open={credentialsOpen}
        onOpenChange={setCredentialsOpen}
        currentEmail={email}
        currentUsername={username}
      />
    </div>
  );
}
