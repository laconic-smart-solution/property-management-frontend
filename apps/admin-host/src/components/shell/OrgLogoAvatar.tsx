import { useEffect, useMemo, useState } from "react";
import { Building2 } from "lucide-react";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { createDocumentApis, extractStoredFileName } from "@repo/document-manager";
import { cn } from "@repo/ui";
import type { OrganizationDto } from "@/shared/types/organization.types";
import { orgInitials } from "@/components/shell/useOrganizationSwitcher";

const orgFileApis = createDocumentApis({
  fileApiOrigin: appEnv.fileApiOrigin,
  docuApiOrigin: appEnv.docuApiOrigin,
  getAccessToken: () => getAccessToken() ?? undefined,
});

const logoBlobUrlCache = new Map<string, string>();

const SIZE_CLASSES = {
  sm: "size-8 rounded-md text-[11px]",
  md: "size-9 rounded-lg text-xs",
  lg: "size-11 rounded-lg text-sm",
  xl: "size-12 rounded-xl text-sm",
} as const;

export function OrgLogoAvatar({
  org,
  size = "md",
  tone = "default",
  className,
}: {
  org: OrganizationDto | null;
  size?: keyof typeof SIZE_CLASSES;
  tone?: "default" | "sidebar";
  className?: string;
}) {
  const rawLogo = org?.logoUrl?.trim() || "";
  const isDirectUrl =
    rawLogo.startsWith("blob:") ||
    rawLogo.startsWith("data:") ||
    /^https?:\/\//i.test(rawLogo);

  const storedKey = useMemo(() => {
    if (!rawLogo || isDirectUrl) return null;
    const extracted = extractStoredFileName(rawLogo);
    return extracted && extracted.length > 0 ? extracted : rawLogo;
  }, [rawLogo, isDirectUrl]);

  const [resolvedUrl, setResolvedUrl] = useState<string | null>(() => {
    if (!rawLogo) return null;
    if (isDirectUrl) return rawLogo;
    return storedKey ? (logoBlobUrlCache.get(storedKey) ?? null) : null;
  });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (!rawLogo) {
      setResolvedUrl(null);
      return;
    }
    if (isDirectUrl) {
      setResolvedUrl(rawLogo);
      return;
    }
    if (!storedKey) {
      setResolvedUrl(null);
      return;
    }
    const cached = logoBlobUrlCache.get(storedKey);
    if (cached) {
      setResolvedUrl(cached);
      return;
    }

    let cancelled = false;
    void orgFileApis
      .downloadFileBlob(storedKey)
      .then((blob) => {
        if (cancelled) return;
        if (blob.type && blob.type.includes("application/json")) {
          throw new Error("Invalid logo response");
        }
        const url = URL.createObjectURL(blob);
        logoBlobUrlCache.set(storedKey, url);
        setResolvedUrl(url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [rawLogo, isDirectUrl, storedKey]);

  const dim = SIZE_CLASSES[size];

  if (!org) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center border border-dashed",
          tone === "sidebar"
            ? "border-sidebar-border bg-sidebar-surface text-sidebar-muted"
            : "border-border bg-muted text-muted-foreground",
          dim,
          className,
        )}
        aria-hidden
      >
        <Building2 className="size-4" />
      </span>
    );
  }

  if (resolvedUrl && !failed) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center overflow-hidden border bg-white p-1 shadow-xs",
          tone === "sidebar" ? "border-sidebar-border/80" : "border-border",
          dim,
          className,
        )}
      >
        <img
          src={resolvedUrl}
          alt=""
          className="size-full object-contain"
          onError={() => setFailed(true)}
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center font-semibold tracking-tight shadow-xs",
        tone === "sidebar"
          ? "bg-primary/90 text-white ring-1 ring-sidebar-brass/40"
          : "bg-primary text-primary-foreground",
        dim,
        className,
      )}
      aria-hidden
    >
      {orgInitials(org.name)}
    </span>
  );
}
