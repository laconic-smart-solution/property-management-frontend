import { Navigate } from "react-router-dom";
import { usePermissionAuthorization } from "@repo/admin-access";
import { MAINT_PERM } from "@maintenance-service/lib/maint-permission-codes";
import { MaintenanceInboxPage } from "./MaintenanceInboxPage";

/**
 * `/maintenance` index: inbox when allowed, otherwise redirect to units or show no-access.
 */
export function MaintenanceModuleHomePage() {
  const { hasEveryPermission, hasPermission, isLoading } =
    usePermissionAuthorization();

  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground">Checking access…</p>
    );
  }

  const canInbox = hasEveryPermission([
    MAINT_PERM.viewInbox,
    MAINT_PERM.ticketList,
  ]);
  const canUnits = hasPermission(MAINT_PERM.viewUnits);

  if (!canInbox && canUnits) {
    return <Navigate to="units" replace />;
  }

  if (!canInbox && !canUnits) {
    return (
      <div className="rounded-lg border border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
        <p className="font-medium text-foreground">No maintenance permissions</p>
        <p className="mt-2">
          Ask an administrator for Maintenance &amp; Service access in Roles →
          Module &amp; permissions.
        </p>
      </div>
    );
  }

  return <MaintenanceInboxPage />;
}
