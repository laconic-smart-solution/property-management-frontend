import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";

type MaintenanceShellProps = {
  children: ReactNode;
};

export function MaintenanceShell({ children }: MaintenanceShellProps) {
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

      <div className="border-b border-border">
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
      </div>

      {children}
    </div>
  );
}
