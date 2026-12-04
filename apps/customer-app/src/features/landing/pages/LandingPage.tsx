import { Link, Navigate, useLocation } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  MessageSquare,
  Receipt,
  User,
  Wrench,
} from "lucide-react";
import { Button } from "@repo/ui";
import heroWorkspace from "@customer-app/assets/marketing/hero-workspace.jpg";
import {
  LandingUnitsShowcase,
  LandingUnitsShowcaseFooter,
} from "@customer-app/features/landing/components/LandingUnitsShowcase";
import { TENANT_CAPABILITY_GROUPS } from "@customer-app/features/landing/lib/landing-content";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import {
  customerSignInUrl,
  customerSignUpUrl,
} from "@customer-app/shared/lib/auth-actions";
import { appHref } from "@customer-app/shared/lib/app-href";

const CAPABILITY_ICONS = {
  calendar: CalendarDays,
  receipt: Receipt,
  wrench: Wrench,
  message: MessageSquare,
  user: User,
} as const;

export function LandingPage() {
  const session = useAuthSession();
  const signedIn = Boolean(
    session?.accessToken && session.user?.role === "customer",
  );
  const location = useLocation();
  const secondaryHref = customerSignInUrl();
  // Signed-in users land on the dashboard, unless they deliberately opened the public site (state.stay).
  const stayOnPublicSite = Boolean(
    (location.state as { stay?: boolean } | null)?.stay,
  );

  if (signedIn && !stayOnPublicSite) {
    return <Navigate to={appHref("dashboard")} replace />;
  }

  return (
    <div className="overflow-x-hidden">
      <section className="relative isolate min-h-[min(78vh,720px)] overflow-hidden">
        <img
          src={heroWorkspace}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/45 to-black/25" />
        <div className="relative mx-auto flex min-h-[min(78vh,720px)] max-w-5xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6 sm:py-32">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/80">
            Your building, on your time
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Find a space that fits today.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-white/85 sm:text-lg">
            Hot desks, meeting rooms, and private offices — see what’s free and book it in minutes.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              className="bg-brass text-brass-foreground hover:bg-brass/90"
              asChild
            >
              <Link to={appHref("explore/units")}>
                Browse spaces <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-white/70 bg-transparent text-white hover:bg-white/10 hover:text-white"
              asChild
            >
              <Link to={signedIn ? appHref("dashboard") : secondaryHref}>
                {signedIn ? "Go to dashboard" : "Sign in"}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section
        id="spaces"
        className="scroll-mt-20 bg-muted/60 px-4 py-16 sm:px-6 sm:py-24"
      >
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Featured spaces
              </h2>
              <p className="mt-3 text-muted-foreground">
                A few spaces from the catalog. Open one for details, then sign in to book.
              </p>
            </div>
          </div>
          <LandingUnitsShowcase />
          <LandingUnitsShowcaseFooter />
        </div>
      </section>

      <section
        id="features"
        className="scroll-mt-20 bg-background px-4 py-16 sm:px-6 sm:py-24"
      >
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            What you can do
          </h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Everything a member needs after they find a space — without the admin noise.
          </p>
          <ul className="mt-12 divide-y divide-border border-y border-border">
            {TENANT_CAPABILITY_GROUPS.map((g) => {
              const Icon = CAPABILITY_ICONS[g.icon];
              return (
                <li
                  key={g.title}
                  className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brass/15 text-brass-ink">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold text-foreground">
                        {g.title}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {g.description}
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" className="shrink-0 self-start sm:self-center" asChild>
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

      <section
        id="access"
        className="scroll-mt-20 px-4 py-16 bg-foreground sm:px-6 sm:py-20"
      >
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <h2 className="text-3xl font-bold tracking-tight text-background sm:text-4xl">
            Ready when you are
          </h2>
          <p className="mt-3 max-w-xl text-background/85">
            Browse what’s available, or sign in to manage bookings, leases, and messages.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              className="bg-brass text-brass-foreground hover:bg-brass/90"
              asChild
            >
              <Link to={appHref("explore/units")}>Browse spaces</Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-background/70 bg-transparent text-background hover:bg-background/10 hover:text-background"
              asChild
            >
              <Link to={signedIn ? appHref("dashboard") : customerSignUpUrl()}>
                {signedIn ? "Go to dashboard" : "Get started"}
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
