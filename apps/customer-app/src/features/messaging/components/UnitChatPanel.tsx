import { PanelRightClose } from "lucide-react";
import { Button } from "@repo/ui";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { resolveAuthServerUserId } from "@customer-app/shared/lib/customer-auth-server-user-id";
import { customerGreetingName, toCustomerUserView } from "@customer-app/shared/lib/customer-user";
import { useCustomerSupportRoomResolve } from "@customer-app/shared/queries/customer-support-chat.query";
import { CustomerSupportChatPanel } from "@customer-app/features/messaging/components/CustomerSupportChatPanel";

export type UnitChatPanelProps = {
  organizationId: number;
  organizationName?: string;
  onCollapse: () => void;
  onRequestService?: () => void;
  className?: string;
};

/**
 * Persistent, collapsible chat sidebar for a unit's detail page (not an overlay — the caller
 * decides whether to show this at all via its own `open` state, and controls layout around it).
 */
export function UnitChatPanel({
  organizationId,
  organizationName,
  onCollapse,
  onRequestService,
  className,
}: UnitChatPanelProps) {
  const session = useAuthSession();
  const userId = resolveAuthServerUserId(session);
  const userName = session?.user.name?.trim() || "";
  const greetName = customerGreetingName(toCustomerUserView(session));

  const roomResolve = useCustomerSupportRoomResolve(userId, userName, organizationId);
  const roomId = roomResolve.data?.roomId ?? "";

  return (
    <div
      className={
        "flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm" +
        (className ? ` ${className}` : "")
      }
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {organizationName ?? "Property support"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            Official team · typically replies during business hours
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {onRequestService ? (
            <Button type="button" size="sm" variant="outline" onClick={onRequestService}>
              Request a service
            </Button>
          ) : null}
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8"
            onClick={onCollapse}
            aria-label="Hide chat"
            title="Hide chat"
          >
            <PanelRightClose className="size-4" aria-hidden />
          </Button>
        </div>
      </div>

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
    </div>
  );
}
