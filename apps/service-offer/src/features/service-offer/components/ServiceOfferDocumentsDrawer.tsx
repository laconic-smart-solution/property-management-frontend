import { getAccessToken, readSessionFromCookies } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { DocumentManager } from "@repo/document-manager";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  cn,
} from "@repo/ui";
import { useMemo } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceId: number;
  serviceName: string;
};

/** Bottom drawer listing SERVICE_OFFER documents — mounts DocumentManager only when open. */
export function ServiceOfferDocumentsDrawer({
  open,
  onOpenChange,
  serviceId,
  serviceName,
}: Props) {
  const uploadedBy = useMemo(() => {
    const u = readSessionFromCookies()?.user;
    return u?.name?.trim() || u?.email?.trim() || "";
  }, []);

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent
        className={cn(
          "inset-x-0 bottom-0 top-auto mt-24 flex h-[min(85vh,820px)] max-h-[85vh] w-full max-w-none flex-col rounded-t-2xl border-t bg-background",
        )}
      >
        <div className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-muted" aria-hidden />
        <DrawerHeader className="shrink-0 text-left">
          <DrawerTitle>Documents</DrawerTitle>
          <DrawerDescription>{serviceName}</DrawerDescription>
        </DrawerHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 sm:px-6">
          {open ? (
            <DocumentManager
              entityType="SERVICE_OFFER"
              entityId={serviceId}
              title="Service documents"
              uploadedBy={uploadedBy}
              prtyApiOrigin={appEnv.prtyApiOrigin}
              getAccessToken={() => getAccessToken() ?? undefined}
              paginationPageParam="svoDocPage"
              paginationPageSizeParam="svoDocPageSize"
            />
          ) : null}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
