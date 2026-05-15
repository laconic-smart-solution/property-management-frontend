import { Outlet } from "react-router-dom";

/**
 * Placeholder for future billing sub-navigation; keeps `/billing/*` as nested routes.
 * Scrolling is handled by the admin shell main region — avoid a nested ScrollArea
 * here or pages get a second (redundant) vertical scrollbar.
 */
export function BillingLayout() {
  return <Outlet />;
}
