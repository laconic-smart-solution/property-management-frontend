import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@repo/ui";
import aboutWorkspace from "@customer-app/assets/marketing/about-workspace.jpg";
import { appHref } from "@customer-app/shared/lib/app-href";

export function AboutPage() {
  return (
    <div className="bg-[#F7F3F0]">
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8B6520]">
            About us
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Workspace that stays simple for members.
          </h1>
          <p className="mt-5 text-lg text-muted-foreground">
            Customer portal helps tenants book and manage space — from hot desks and
            meeting rooms to private offices — without the back-office complexity.
          </p>
        </div>

        <div className="mt-12 grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="space-y-5 text-base leading-relaxed text-muted-foreground">
            <p>
              We work with operators who run the buildings. Our job is the day-to-day
              experience: finding availability, making reservations, paying from a booking,
              requesting service, and messaging the property team.
            </p>
            <p>
              This site is the public front of a broader property-management platform. What
              you see here is the member slice — calm, clear, and focused on the journeys
              that matter after you walk through the door.
            </p>
            <p>
              Production deployments are configured by your operator. Spaces, access rules,
              and support channels follow their building setup.
            </p>
            <Button className="mt-2 bg-primary text-white hover:bg-primary/90" asChild>
              <Link to={appHref("explore/units")}>
                Browse spaces <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
          </div>
          <div className="overflow-hidden rounded-2xl shadow-sm">
            <img
              src={aboutWorkspace}
              alt="People meeting in a modern office lounge"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
