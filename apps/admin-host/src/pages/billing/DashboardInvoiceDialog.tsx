import { usePermissionAuthorization } from "@repo/admin-access";
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  EmptyState,
} from "@repo/ui";
import { Lock, Maximize2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { BillingInvoicesPage } from "@/pages/BillingInvoicesPage";
import { BILLING_PERM } from "@/pages/billing/billing-permission-codes";

const BILLING_LIST_PATH = "/billing";

export function DashboardInvoiceDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { hasPermission, isLoading } = usePermissionAuthorization();
  const canView = hasPermission(BILLING_PERM.viewList);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] w-full max-w-6xl flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl">
        <DialogHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-stone-200 px-6 py-4">
          <DialogTitle>Invoices & billing</DialogTitle>
          <Button
            variant="ghost"
            size="icon"
            title="Open full page"
            aria-label="Open full page"
            onClick={() => {
              onOpenChange(false);
              navigate(BILLING_LIST_PATH);
            }}
          >
            <Maximize2 />
          </Button>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex h-40 items-center justify-center text-sm text-stone-400">
              Checking permissions…
            </div>
          ) : canView ? (
            <BillingInvoicesPage />
          ) : (
            <EmptyState
              icon={Lock}
              title="You don't have permission"
              description="You don't have access to view invoices. Contact an admin if you think this is a mistake."
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
