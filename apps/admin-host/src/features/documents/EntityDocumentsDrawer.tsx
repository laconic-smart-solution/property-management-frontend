import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { DocumentManager, type EntityType } from "@repo/document-manager";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  cn,
} from "@repo/ui";
import type { ReactNode } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entityType: EntityType;
  entityId: number;
  title: string;
  uploadedBy: string;
  documentTypeManageDialog?: (ctx: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }) => ReactNode;
};

/** Bottom drawer with DocumentManager — same pattern as Company Services. */
export function EntityDocumentsDrawer({
  open,
  onOpenChange,
  entityType,
  entityId,
  title,
  uploadedBy,
  documentTypeManageDialog,
}: Props) {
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
          <DrawerDescription>{title}</DrawerDescription>
        </DrawerHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 sm:px-6">
          {open ? (
            <DocumentManager
              entityType={entityType}
              entityId={entityId}
              title="Documents"
              uploadedBy={uploadedBy}
              prtyApiOrigin={appEnv.prtyApiOrigin}
              getAccessToken={() => getAccessToken() ?? undefined}
              paginationPageParam="docPage"
              paginationPageSizeParam="docPageSize"
              documentTypeManageDialog={documentTypeManageDialog}
            />
          ) : null}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
