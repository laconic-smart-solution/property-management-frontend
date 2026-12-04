import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, Clock, Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import { Button } from "@repo/ui";
import contactWorkspace from "@customer-app/assets/marketing/contact-workspace.jpg";
import { BRAND } from "@customer-app/config/brand";
import { FAQ_ITEMS } from "@customer-app/features/landing/lib/landing-content";
import { appHref } from "@customer-app/shared/lib/app-href";

function ContactCard({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
  href?: string;
}) {
  const body = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brass-soft text-brass-ink">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-medium text-muted-foreground">{label}</span>
        <span className="block break-words text-sm font-semibold text-foreground">{value}</span>
      </span>
    </>
  );
  const cls = "flex items-center gap-3 rounded-2xl border border-border bg-card p-4";
  return href ? (
    <a href={href} className={`${cls} transition-colors hover:border-primary/40`}>
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function ContactPage() {
  const { email, phone, address, hours } = BRAND.contact;
  const hasContactDetails = Boolean(email || phone || address || hours);

  return (
    <div className="bg-background">
      <section className="relative isolate overflow-hidden">
        <img
          src={contactWorkspace}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-black/60" />
        <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/75">
            Contact
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            We’re here to help.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-white/85">
            Questions about a space, a booking or your account? Reach the property team the way
            that suits you.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
            <MessageSquare className="size-5" aria-hidden />
          </span>
          <h2 className="mt-5 text-xl font-semibold text-foreground">Message the property team</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            The fastest way to reach us. Sign in and open Messages to chat with property managers
            and the front desk — booking and maintenance updates also appear in Notifications.
          </p>
          <Button className="mt-6" asChild>
            <Link to={appHref("messages")}>
              Open messages <ArrowRight className="ml-1 size-4" />
            </Link>
          </Button>
        </div>

        <div className="space-y-3">
          {hasContactDetails ? (
            <>
              {email ? <ContactCard icon={Mail} label="Email" value={email} href={`mailto:${email}`} /> : null}
              {phone ? (
                <ContactCard icon={Phone} label="Phone" value={phone} href={`tel:${phone.replace(/\s+/g, "")}`} />
              ) : null}
              {address ? <ContactCard icon={MapPin} label="Address" value={address} /> : null}
              {hours ? <ContactCard icon={Clock} label="Opening hours" value={hours} /> : null}
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-card/60 p-6 text-sm leading-relaxed text-muted-foreground">
              Looking for phone or email? Your property team shares its direct contact details in
              your booking confirmation and lease documents. You can always reach them through
              in-app messages.
            </div>
          )}
        </div>
      </section>

      <section className="bg-muted/60 px-4 py-14 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Frequently asked questions
          </h2>
          <div className="mt-8 space-y-3">
            {FAQ_ITEMS.map((item) => (
              <details
                key={item.q}
                className="group rounded-2xl border border-border bg-card px-5 py-4"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
