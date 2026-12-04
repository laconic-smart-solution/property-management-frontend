import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@repo/ui";
import aboutWorkspace from "@customer-app/assets/marketing/about-workspace.jpg";
import { BRAND_NAME } from "@customer-app/config/brand";
import { ABOUT_VALUES } from "@customer-app/features/landing/lib/landing-content";
import { appHref } from "@customer-app/shared/lib/app-href";

export function AboutPage() {
  return (
    <div className="bg-background">
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass-ink">
              About {BRAND_NAME}
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Workspace that stays simple.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
              We make it easy to find, book and manage space — from a hot desk for the afternoon
              to a private office for the year — without the back-office complexity.
            </p>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Behind every space is a property team running the building. {BRAND_NAME} is
              where you meet them: search real availability, see the full price up front, pay
              online, and keep your invoices, leases and requests together.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link to={appHref("explore/units")}>
                  Explore spaces <ArrowRight className="ml-1 size-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to={appHref("contact")}>Contact us</Link>
              </Button>
            </div>
          </div>
          <div className="overflow-hidden rounded-3xl shadow-sm ring-1 ring-border">
            <img
              src={aboutWorkspace}
              alt="People meeting in a modern office lounge"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="bg-muted/60 px-4 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            What we care about
          </h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {ABOUT_VALUES.map((v) => (
              <li key={v.title} className="rounded-2xl border border-border bg-card p-6">
                <h3 className="text-lg font-semibold text-foreground">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {v.description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
