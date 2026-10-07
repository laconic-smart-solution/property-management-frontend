import { useMemo, useState, type ReactNode } from "react";
import { WorkspaceExternalDrillDownsProvider } from "@repo/workspace";
import { WorkspaceInvoiceDialog } from "@/pages/billing/WorkspaceInvoiceDialog";

/**
 * Registers the Invoice & Billing dashboard drill-down. Billing lives inside
 * admin-host (not its own workspace like Booking/Rental/Contract/Service),
 * so dashboard can't import it directly — this feeds the opener in from the
 * host side instead. Mounted in AdminLayout, inside the router, so the
 * dialog's "open full page" action can call useNavigate.
 */
export function WorkspaceInvoiceDrillDownProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const drillDowns = useMemo(() => ({ invoice: () => setOpen(true) }), []);

  return (
    <WorkspaceExternalDrillDownsProvider drillDowns={drillDowns}>
      {children}
      <WorkspaceInvoiceDialog open={open} onOpenChange={setOpen} />
    </WorkspaceExternalDrillDownsProvider>
  );
}
