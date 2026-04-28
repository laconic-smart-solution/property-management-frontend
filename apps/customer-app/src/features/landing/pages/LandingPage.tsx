import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@repo/ui";
import {
  LandingUnitsShowcase,
  LandingUnitsShowcaseFooter,
} from "@customer-app/features/landing/components/LandingUnitsShowcase";
import { TENANT_CAPABILITY_GROUPS } from "@customer-app/features/landing/lib/landing-content";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

export function LandingPage() {
  const { orgHref } = useCustomerOrganization();
  return (
    <div className="overflow-x-hidden">
      <section className="relative border-b border-border bg-gradient-to-b from-accent/40 to-background px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">
            Tenant experience
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Your workspace, bookings, and services — in one calm, modern app.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Built from the same capability model as the platform: reservations,
            payments on bookings, maintenance, messaging, and account tools —
            without the admin noise.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" asChild>
              <Link to={orgHref("dashboard")}>
                Get started <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to={orgHref("explore/units")}>Browse spaces</Link>
            </Button>
          </div>
        </div>
      </section>

      <section
        id="spaces"
        className="scroll-mt-20 border-b border-border bg-background px-4 py-16 sm:px-6 sm:py-24"
      >
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-bold text-foreground">
            Explore available spaces
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
            Live units from our catalog — open any space to see details. Sign in
            when you&apos;re ready to book.
          </p>
          <LandingUnitsShowcase />
          <LandingUnitsShowcaseFooter />
        </div>
      </section>

      <section
        id="features"
        className="scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24"
      >
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-bold text-foreground">
            What you can do as a tenant
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
            Mapped from the platform&apos;s core modules — only the journeys
            that matter to you.
          </p>
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {TENANT_CAPABILITY_GROUPS.map((g) => (
              <li
                key={g.title}
                className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <h3 className="text-lg font-semibold text-foreground">
                  {g.title}
                </h3>
                <p className="mt-2 flex-1 text-sm text-muted-foreground">
                  {g.description}
                </p>
                <ul className="mt-4 space-y-2">
                  {g.bullets.map((b) => (
                    <li key={b} className="flex gap-2 text-sm text-foreground">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-primary"
                        aria-hidden
                      />
                      {b}
                    </li>
                  ))}
                </ul>
                <Button className="mt-6 w-full" variant="secondary" asChild>
                  <Link to={orgHref(g.href)}>{g.cta}</Link>
                </Button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="access"
        className="scroll-mt-20 border-t border-border bg-muted/20 px-4 py-16 sm:px-6 sm:py-24"
      >
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold text-foreground">Simple access</h2>
          <p className="mt-3 text-muted-foreground">
            This demo uses dummy data. Production plans and access rules will
            come from your operator.
          </p>
          <div className="mt-10 rounded-2xl border border-border bg-card p-8 shadow-sm">
            <p className="text-sm font-medium text-primary">Member access</p>
            <p className="mt-2 text-4xl font-bold">Included with your lease</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Book spaces, pay from your bookings, request service, and message
              your property team.
            </p>
            <Button className="mt-8" size="lg" asChild>
              <Link to={orgHref("dashboard")}>Open the app</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
