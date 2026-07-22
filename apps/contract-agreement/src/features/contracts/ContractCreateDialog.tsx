import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";
import { lazy, Suspense } from "react";

const ContractCreatePage = lazy(async () => {
  const m = await import("@contract-agreement/pages/ContractCreatePage");
  return { default: m.ContractCreatePage };
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (createdId?: number) => void;
};

/** Fixed-size create-contract dialog — mounts form only while open. */
export function ContractCreateDialog({
  open,
  onOpenChange,
  onCreated,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(85vh,860px)] w-[min(720px,96vw)] max-w-[min(720px,96vw)] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4 text-left">
          <DialogTitle>New contract</DialogTitle>
          <DialogDescription>
            Create a Lily service contract without leaving the list.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {open ? (
            <Suspense
              fallback={
                <p className="text-sm text-muted-foreground">Loading form…</p>
              }
            >
              <ContractCreatePage
                embedded
                onCancel={() => onOpenChange(false)}
                onSuccess={(id) => {
                  onOpenChange(false);
                  onCreated?.(id);
                }}
              />
            </Suspense>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
