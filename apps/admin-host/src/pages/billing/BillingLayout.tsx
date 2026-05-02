import { ScrollArea } from "@repo/ui";
import { Outlet } from "react-router-dom";

/**
 * Placeholder for future billing sub-navigation; keeps `/billing/*` as nested routes.
 */
export function BillingLayout() {
  return (
    <ScrollArea className="max-h-[calc(100vh-6.5rem)]">
      <Outlet />
    </ScrollArea>
  );
}
