import { Link, useParams } from "react-router-dom";
import { appHref } from "@customer-app/shared/lib/app-href";
import { cn } from "@repo/ui";
import { CustomerSupportChatPanel } from "@customer-app/features/messaging/components/CustomerSupportChatPanel";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { customerGreetingName, toCustomerUserView } from "@customer-app/shared/lib/customer-user";

export function ChatThreadPage() {
  const { conversationId } = useParams();
  const roomId = conversationId?.trim() ?? "";
  const session = useAuthSession();
  const greetName = customerGreetingName(toCustomerUserView(session));

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden border-t border-border bg-background">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-muted/20 lg:flex">
        <div className="px-4 py-4">
          <h1 className="text-lg font-semibold tracking-tight">Messages</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">Your property team</p>
        </div>
        <nav className="px-2" aria-label="Conversations">
          <div className="flex items-center gap-3 rounded-xl bg-card px-3 py-2.5 shadow-sm ring-1 ring-border">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              PS
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">Property support</span>
              <span className="block truncate text-[11px] text-muted-foreground">
                Chat with the admin team
              </span>
            </span>
          </div>
        </nav>
      </aside>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-card">
        <header className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3 sm:px-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            PS
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-foreground">Property support</p>
            <p className="truncate text-xs text-muted-foreground">
              Official team · typically replies during business hours
            </p>
          </div>
        </header>

        <CustomerSupportChatPanel
          roomId={roomId}
          className="flex min-h-0 flex-1 flex-col"
          greetingName={greetName}
        />
      </section>

      <aside className="hidden w-72 shrink-0 flex-col border-l border-border bg-muted/10 p-5 xl:flex">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Property support</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Chat with the team that manages your bookings, billing, and spaces.
            </p>
          </div>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            PS
          </span>
        </div>
        <ul className="mt-5 space-y-2 text-sm">
          <AsideLink to={appHref("bookings")} label="My bookings" />
          <AsideLink to={appHref("invoices")} label="Invoices" />
          <AsideLink to={appHref("leases")} label="Contracts" />
          <AsideLink to={appHref("dashboard")} label="Dashboard" />
        </ul>
        <p className="mt-auto pt-6 text-[11px] leading-relaxed text-muted-foreground">
          For urgent building issues, include your unit and a time we can reach you.
        </p>
      </aside>
    </div>
  );
}

function AsideLink({ to, label }: { to: string; label: string }) {
  return (
    <li>
      <Link
        to={to}
        className={cn(
          "block rounded-lg px-2 py-1.5 text-foreground transition-colors hover:bg-accent/60",
        )}
      >
        {label}
      </Link>
    </li>
  );
}
