import { useState } from "react";
import { Button, showToast } from "@repo/ui";
import { PenLine } from "lucide-react";
import { LilyAuthenticatedFileImage } from "@/pages/billing/LilyAuthenticatedFileImage";
import { fetchCurrentUserESignImageUrl } from "@/shared/api/lily-users-api";

type InvoiceRoleSignControlProps = {
  label: string;
  imageUrl: string;
  onSigned: (url: string) => void;
  onCleared: () => void;
  canSign?: boolean;
};

/** Admin-only Sign: snapshots the current user's profile e-sign onto this invoice line. */
export function InvoiceRoleSignControl({
  label,
  imageUrl,
  onSigned,
  onCleared,
  canSign = false,
}: InvoiceRoleSignControlProps) {
  const [busy, setBusy] = useState(false);
  const hasImage = Boolean(imageUrl.trim());

  async function sign() {
    setBusy(true);
    try {
      const url = await fetchCurrentUserESignImageUrl();
      onSigned(url);
      showToast.success({ title: `${label} signed` });
    } catch (e) {
      showToast.error({
        title: `Could not sign ${label}`,
        description: e instanceof Error ? e.message : "Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-lg border border-stone-200 bg-white px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-stone-800">{label} e-sign</p>
        {canSign ? (
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="gap-1.5"
              disabled={busy}
              onClick={() => void sign()}
            >
              <PenLine className="size-3.5" />
              {busy ? "Signing…" : hasImage ? "Re-sign" : "Sign"}
            </Button>
            {hasImage ? (
              <Button type="button" size="sm" variant="ghost" onClick={onCleared}>
                Clear
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      {hasImage ? (
        <LilyAuthenticatedFileImage
          source={imageUrl}
          alt={`${label} signature`}
          className="mt-2"
          imgClassName="max-h-12 max-w-[160px] object-contain"
          minHeightClass="min-h-10"
        />
      ) : (
        <p className="mt-1.5 text-xs text-stone-500">
          {canSign
            ? "Uses the e-sign on your profile."
            : "You do not have permission to sign this field."}
        </p>
      )}
    </div>
  );
}
