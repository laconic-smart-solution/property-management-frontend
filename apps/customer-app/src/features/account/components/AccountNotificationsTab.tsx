import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { Button } from "@repo/ui";
import { appHref } from "@customer-app/shared/lib/app-href";

/** No preference API yet — be honest instead of showing checkboxes that don't save. */
export function AccountNotificationsTab() {
  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Bell className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">Notification preferences</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Choosing which alerts you receive isn’t available yet. For now you’ll get in-app
            notifications for bookings, invoices, maintenance requests and announcements — look
            for the bell icon at the top of the page.
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link to={appHref("notifications")}>Open notifications</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
