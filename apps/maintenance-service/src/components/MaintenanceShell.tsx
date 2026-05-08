import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { usePermissionAuthorization } from "@repo/admin-access";
import { MAINT_PERM } from "@maintenance-service/lib/maint-permission-codes";

type MaintenanceShellProps = {
  children: ReactNode;
};

export function MaintenanceShell({ children }: MaintenanceShellProps) {
  const { hasEveryPermission, hasPermission, isLoading } =
    usePermissionAuthorization();

  const showInboxNav =
    !isLoading &&
    hasEveryPermission([MAINT_PERM.viewInbox, MAINT_PERM.ticketList]);
  const showUnitsNav = !isLoading && hasPermission(MAINT_PERM.viewUnits);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">Operations</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Maintenance &amp; service
        </h1>
        <p className="text-sm text-muted-foreground">
          Track customer repair requests and see which units are marked maintenance (paginated).
        </p>
      </div>

      {showInboxNav || showUnitsNav ? (
        <div className="border-b border-border">
          {showInboxNav ? (
            <NavLink
              to="/maintenance"
              end
              className={({ isActive }) =>
                `mr-6 inline-block pb-3 text-sm font-medium transition-colors ${
                  isActive
                    ? "border-b-2 border-primary text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`
              }
            >
              All requests
            </NavLink>
          ) : null}
          {showUnitsNav ? (
            <NavLink
              to="/maintenance/units"
              className={({ isActive }) =>
                `inline-block pb-3 text-sm font-medium transition-colors ${
                  isActive
                    ? "border-b-2 border-primary text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`
              }
            >
              Maintenance units
            </NavLink>
          ) : null}
        </div>
      ) : null}

      {children}
    </div>
  );
}
