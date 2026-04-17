import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";

type MaintenanceShellProps = {
  children: ReactNode;
};

export function MaintenanceShell({ children }: MaintenanceShellProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">Operations</p>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Maintenance &amp; service</h1>
          <Link
            to="/maintenance"
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Inbox
          </Link>
        </div>
        <p className="text-sm text-muted-foreground">
          Mock data stored in browser localStorage — shared with the customer app for demos.
        </p>
      </div>

      <div className="border-b border-border">
        <NavLink
          to="/maintenance"
          end
          className={({ isActive }) =>
            `mr-4 inline-block pb-3 text-sm font-medium transition-colors ${
              isActive
                ? "border-b-2 border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`
          }
        >
          All requests
        </NavLink>
      </div>

      {children}
    </div>
  );
}
