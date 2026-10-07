import { Link } from "react-router-dom";
import { ArrowRight, MessageSquare } from "lucide-react";
import { Button } from "@repo/ui";
import contactWorkspace from "@customer-app/assets/marketing/contact-workspace.jpg";
import { appHref } from "@customer-app/shared/lib/app-href";

export function ContactPage() {
  return (
    <div className="bg-[#F7F3F0]">
      <section className="relative isolate overflow-hidden">
        <img
          src={contactWorkspace}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-black/55" />
        <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/75">
            Contact
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Reach your property team in the app.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-white/85">
            For questions about your account, a booking, or your lease, the fastest path is
            usually in-app messaging and notifications.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-background p-8 shadow-sm">
          <span className="flex size-11 items-center justify-center rounded-full bg-[#E7AE59]/15 text-[#8B6520]">
            <MessageSquare className="size-5" aria-hidden />
          </span>
          <h2 className="mt-5 text-xl font-semibold text-foreground">
            Member support
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Sign in and open Messages to chat with property managers and front desk. Booking
            and maintenance updates also appear in Notifications.
          </p>
          <Button className="mt-6 bg-primary text-white hover:bg-primary/90" asChild>
            <Link to={appHref("messages")}>
              Open messages <ArrowRight className="ml-1 size-4" />
            </Link>
          </Button>
        </div>

        <div className="rounded-2xl border border-border bg-background p-8 shadow-sm">
          <h2 className="text-xl font-semibold text-foreground">Platform support</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            For product or technical issues with Customer portal, contact your organization&apos;s
            administrator or the support channel they provide. Add your production email,
            phone, or ticketing link here when you go live.
          </p>
          <p className="mt-6 text-sm text-muted-foreground">
            This page does not collect messages — use the channels your operator shares for
            live support.
          </p>
          <Button variant="outline" className="mt-6" asChild>
            <Link to={appHref("about")}>About the portal</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
