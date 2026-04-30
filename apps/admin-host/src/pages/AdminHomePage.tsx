import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Building2, LayoutDashboard, LogOut } from "lucide-react";
import { Button, cn } from "@repo/ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import { signOutAndRedirect } from "@/lib/auth-actions";

export function AdminHomePage() {
  const session = useMemo(() => readSessionFromCookies(), []);
  const user = session?.user;
  const displayName = user?.name?.trim() || "Admin";

  return (
    <div className="flex min-h-[80vh] flex-col bg-background">
      <main className="flex flex-1 items-center justify-center p-6">
        <div
          className={cn(
            "w-full max-w-lg rounded-xl border border-border bg-card p-8 shadow-sm",
            "text-center sm:p-10",
          )}
        >
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Building2 className="size-7" aria-hidden />
          </div>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-foreground">
            Welcome to PropManager
          </h1>
          <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground">
            Admin workspace for operating properties, bookings, tenants,
            billing, maintenance, and reporting—aligned to your organization and
            access profile.
          </p>
          <p className="mt-4 text-xs text-muted-foreground">
            After you switch organization, you land here; use the dashboard for
            module navigation.
          </p>
        </div>
      </main>
    </div>
  );
}
