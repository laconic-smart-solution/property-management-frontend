import { Drawer } from "vaul";
import { X } from "lucide-react";
import { Button } from "@repo/ui";
import { cn } from "@tenant-management/lib/cn";

export function AppDrawer({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} direction="right">
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm" />
        <Drawer.Content
          className={cn(
            "fixed bottom-0 right-0 z-50 mt-24 flex h-full w-[min(480px,100%)] flex-col rounded-l-lg border-l border-t border-stone-200 bg-white shadow-xl outline-none",
          )}
        >
          <div className="flex items-start justify-between gap-3 border-b border-stone-200 px-5 py-4">
            <div className="min-w-0">
              <Drawer.Title className="truncate text-lg font-semibold text-stone-900">
                {title}
              </Drawer.Title>
              {description ? (
                <Drawer.Description className="mt-1 text-sm text-stone-500">
                  {description}
                </Drawer.Description>
              ) : null}
            </div>
            <button
              type="button"
              className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              aria-label="Close"
              onClick={() => onOpenChange(false)}
            >
              <X className="size-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer ? (
            <div className="border-t border-stone-200 px-5 py-4">{footer}</div>
          ) : null}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export function DrawerFooterActions({
  onClose,
  primaryLabel,
  onPrimary,
  primaryPending,
}: {
  onClose: () => void;
  primaryLabel: string;
  onPrimary: () => void;
  primaryPending?: boolean;
}) {
  return (
    <div className="flex justify-end gap-2">
      <Button type="button" variant="outline" onClick={onClose}>
        Close
      </Button>
      <Button type="button" disabled={primaryPending} onClick={onPrimary}>
        {primaryPending ? "Saving…" : primaryLabel}
      </Button>
    </div>
  );
}
