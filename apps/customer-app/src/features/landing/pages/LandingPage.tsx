import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  MessageSquare,
  Receipt,
  User,
  Wrench,
} from "lucide-react";
import { Button, cn } from "@repo/ui";
import heroWorkspace from "@customer-app/assets/marketing/hero-workspace.jpg";
import { LandingCategoryStrip } from "@customer-app/features/landing/components/LandingCategoryStrip";
import { LandingQuickSearch } from "@customer-app/features/landing/components/LandingQuickSearch";
import {
  LandingUnitsShowcase,
  LandingUnitsShowcaseFooter,
} from "@customer-app/features/landing/components/LandingUnitsShowcase";
import {
  HOW_IT_WORKS_STEPS,
  TENANT_CAPABILITY_GROUPS,
} from "@customer-app/features/landing/lib/landing-content";
import type { CustomerExploreListingMode } from "@customer-app/features/explore/lib/customer-explore-unit-filter";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { customerSignUpUrl } from "@customer-app/shared/lib/auth-actions";
import { appHref } from "@customer-app/shared/lib/app-href";

const CAPABILITY_ICONS = {
  calendar: CalendarDays,
  receipt: Receipt,
  wrench: Wrench,
  message: MessageSquare,
  user: User,
} as const;

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="max-w-2xl">
      {eyebrow ? (
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass-ink">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-3 text-base text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}

export function LandingPage() {
  const session = useAuthSession();
  const signedIn = Boolean(
    session?.accessToken && session.user?.role === "customer",
  );
  const location = useLocation();
  const [showcaseMode, setShowcaseMode] = useState<CustomerExploreListingMode>("book");
  // Signed-in users land on the dashboard, unless they deliberately opened the public site (state.stay).
  const stayOnPublicSite = Boolean(
    (location.state as { stay?: boolean } | null)?.stay,
  );

  if (signedIn && !stayOnPublicSite) {
    return <Navigate to={appHref("dashboard")} replace />;
  }

  return (
    <div className="overflow-x-hidden">
      {/* Hero + quick search */}
      <section className="relative isolate overflow-hidden">
        <img
          src={heroWorkspace}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/50 to-black/30" />
        <div className="relative mx-auto flex max-w-5xl flex-col items-center px-4 pb-14 pt-20 text-center sm:px-6 sm:pb-20 sm:pt-28">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/80">
            Your building, on your time
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Find a space that fits today.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-white/85 sm:text-lg">
            Hot desks, meeting rooms, and private offices — see what’s free and book it in minutes.
          </p>
          <LandingQuickSearch className="mt-10" />
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-white/85">
            <Link
              to={appHref("explore/floor-plan")}
              className="underline-offset-4 hover:underline"
            >
              Browse by floor plan
            </Link>
            <Link
              to={signedIn ? appHref("dashboard") : customerSignUpUrl()}
              className="underline-offset-4 hover:underline"
            >
              {signedIn ? "Go to dashboard" : "Create a free account"}
            </Link>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="bg-background px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <SectionHeading eyebrow="Explore" title="Pick the kind of space you need" />
          <div className="mt-8">
            <LandingCategoryStrip />
          </div>
        </div>
      </section>

      {/* Featured spaces */}
      <section
        id="spaces"
        className="scroll-mt-20 bg-muted/60 px-4 py-16 sm:px-6 sm:py-20"
      >
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              eyebrow="Featured"
              title="Spaces ready to book"
              description="A few spaces from the catalog. Open one for photos, rates and availability."
            />
            <div
              role="radiogroup"
              aria-label="Listing type"
              className="inline-flex shrink-0 self-start rounded-xl bg-card p-1 ring-1 ring-border sm:self-auto"
            >
              {(["book", "rent"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={showcaseMode === m}
                  onClick={() => setShowcaseMode(m)}
                  className={cn(
                    "rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors",
                    showcaseMode === m
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {m === "book" ? "Book" : "Rent"}
                </button>
              ))}
            </div>
          </div>
          <LandingUnitsShowcase mode={showcaseMode} />
          <LandingUnitsShowcaseFooter mode={showcaseMode} />
        </div>
      </section>

      {/* How it works */}
      <section className="bg-background px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading eyebrow="How it works" title="From search to settled in three steps" />
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((step, index) => (
              <li
                key={step.title}
                className="relative rounded-2xl border border-border bg-card p-6"
              >
                <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-foreground">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Member benefits */}
      <section id="features" className="scroll-mt-20 bg-muted/60 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="For members"
            title="Everything after you find a space"
            description="One account for bookings, payments, leases, service requests and messages."
          />
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TENANT_CAPABILITY_GROUPS.map((g) => {
              const Icon = CAPABILITY_ICONS[g.icon];
              return (
                <li
                  key={g.title}
                  className="flex flex-col rounded-2xl border border-border bg-card p-6"
                >
                  <span className="flex size-11 items-center justify-center rounded-xl bg-brass-soft text-brass-ink">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-foreground">{g.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {g.description}
                  </p>
                  <Button variant="ghost" className="mt-4 -ml-3 self-start" asChild>
                    <Link to={appHref(g.href)}>
                      {g.cta}
                      <ArrowRight className="ml-1 size-4" />
                    </Link>
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Final CTA */}
      <section id="access" className="scroll-mt-20 bg-primary px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <h2 className="text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl">
            Ready when you are
          </h2>
          <p className="mt-3 max-w-xl text-primary-foreground/85">
            Browse what’s available, or create an account to manage bookings, leases and messages.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              className="bg-brass text-brass-foreground hover:bg-brass/90"
              asChild
            >
              <Link to={appHref("explore/units")}>Explore spaces</Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-primary-foreground/60 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              asChild
            >
              <Link to={signedIn ? appHref("dashboard") : customerSignUpUrl()}>
                {signedIn ? "Go to dashboard" : "Create free account"}
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
