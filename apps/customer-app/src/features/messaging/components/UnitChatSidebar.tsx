import { useState } from "react";
import { MessageSquare } from "lucide-react";
import {
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  type ButtonProps,
} from "@repo/ui";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { resolveAuthServerUserId } from "@customer-app/shared/lib/customer-auth-server-user-id";
import { customerGreetingName, toCustomerUserView } from "@customer-app/shared/lib/customer-user";
import { useCustomerSupportRoomResolve } from "@customer-app/shared/queries/customer-support-chat.query";
import { CustomerSupportChatPanel } from "@customer-app/features/messaging/components/CustomerSupportChatPanel";
import { RequestServiceFromChatDialog } from "@customer-app/features/messaging/components/RequestServiceFromChatDialog";

export type UnitChatSidebarProps = {
  organizationId: number;
  organizationName?: string;
  triggerLabel?: string;
  triggerVariant?: ButtonProps["variant"];
  triggerSize?: ButtonProps["size"];
  triggerClassName?: string;
};

/**
 * Collapsible chat panel for a unit's booking/rental detail page: closed by default, slides in
 * from the right when opened, closes back down to just the trigger button. Resolves (or creates)
 * the room for this organization only once opened, so visiting the page never creates a room.
 */
export function UnitChatSidebar({
  organizationId,
  organizationName,
  triggerLabel = "Chat",
  triggerVariant = "outline",
  triggerSize,
  triggerClassName,
}: UnitChatSidebarProps) {
  const [open, setOpen] = useState(false);
  const [requestServiceOpen, setRequestServiceOpen] = useState(false);

  const session = useAuthSession();
  const userId = resolveAuthServerUserId(session);
  const userName = session?.user.name?.trim() || "";
  const greetName = customerGreetingName(toCustomerUserView(session));

  const roomResolve = useCustomerSupportRoomResolve(open ? userId : "", userName, organizationId);
  const roomId = roomResolve.data?.roomId ?? "";

  return (
    <>
      <Button
        type="button"
        variant={triggerVariant}
        size={triggerSize}
        className={triggerClassName}
        onClick={() => setOpen(true)}
      >
        <MessageSquare className="size-4" aria-hidden />
        {triggerLabel}
      </Button>

      <Drawer open={open} onOpenChange={setOpen} direction="right">
        <DrawerContent className="flex w-full max-w-[min(100%,420px)] flex-col gap-0 border-l p-0 data-[vaul-drawer-direction=right]:h-full">
          <DrawerHeader className="flex shrink-0 flex-row items-center justify-between gap-3 border-b border-border text-left">
            <div className="min-w-0">
              <DrawerTitle className="truncate">
                {organizationName ?? "Property support"}
              </DrawerTitle>
              <p className="truncate text-xs text-muted-foreground">
                Official team · typically replies during business hours
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setRequestServiceOpen(true)}
              >
                Request a service
              </Button>
              <DrawerClose asChild>
                <Button type="button" variant="ghost" size="sm">
                  Close
                </Button>
              </DrawerClose>
            </div>
          </DrawerHeader>

          {roomId ? (
            <CustomerSupportChatPanel
              roomId={roomId}
              className="flex min-h-0 flex-1 flex-col"
              greetingName={greetName}
            />
          ) : (
            <div className="flex min-h-0 flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
              Opening chat…
            </div>
          )}
        </DrawerContent>
      </Drawer>

      <RequestServiceFromChatDialog
        open={requestServiceOpen}
        onOpenChange={setRequestServiceOpen}
        organizationId={organizationId}
        organizationName={organizationName ?? "this property"}
      />
    </>
  );
}
