import { ChevronDown, ChevronRight, Globe, MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import {
  useCustomerOrganization,
  type CustomerOrganizationContextValue,
} from "@customer-app/shared/context/CustomerOrganizationContext";
import {
  customerOrganizationDisplayName,
  customerOrganizationInitials,
} from "@customer-app/shared/lib/customer-org-brand";

type SiteFooterProps = {
  variant: "marketing" | "app";
};

type FooterSection = {
  title: string;
  links: Array<{ label: string; to: string }>;
};

function marketingSections(
  orgHref: CustomerOrganizationContextValue["orgHref"],
): FooterSection[] {
  return [
    {
      title: "Company",
      links: [
        { label: "About us", to: orgHref("about") },
        { label: "Contact us", to: orgHref("contact") },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Terms of service", to: orgHref("terms") },
        { label: "Privacy policy", to: orgHref("privacy") },
        { label: "Cookie policy", to: orgHref("cookies") },
      ],
    },
  ];
}

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <li>
      <Link
        to={to}
        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        {children}
      </Link>
    </li>
  );
}

function BrandLogo({
  homeTo,
  brandName,
  initials,
}: {
  homeTo: string;
  brandName: string;
  initials: string;
}) {
  return (
    <Link to={homeTo} className="flex min-w-0 max-w-full items-center gap-2">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#E7AE59]">
        <span className="text-[11px] font-bold leading-none text-white">
          {initials}
        </span>
      </div>
      <span className="truncate text-base font-semibold text-foreground">
        {brandName}
      </span>
    </Link>
  );
}

function MarketingFooterDesktop({
  orgHref,
  brandName,
  initials,
}: {
  orgHref: CustomerOrganizationContextValue["orgHref"];
  brandName: string;
  initials: string;
}) {
  const sections = marketingSections(orgHref);
  return (
    <footer className="hidden border-t border-border bg-muted/30 lg:block">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <BrandLogo homeTo={orgHref("")} brandName={brandName} initials={initials} />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
              Your workspace, beautifully managed. Book, manage, and pay for
              co-working spaces, meeting rooms, and private offices with ease.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:max-w-md lg:col-span-7 lg:max-w-none lg:justify-end">
            {sections.map((section) => (
              <div key={section.title}>
                <h3 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  {section.title}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {section.links.map((link) => (
                    <FooterLink key={link.label} to={link.to}>
                      {link.label}
                    </FooterLink>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-8">
          <div className="w-full max-w-sm">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              Get updates
            </h3>
            <form className="mt-3 flex gap-2">
              <input
                type="email"
                aria-label="Email for updates"
                placeholder="your@email.com"
                className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#E7AE59] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#D49A42]"
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} {brandName}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            {/* <button
              type="button"
              className="flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:border-stone-300"
            >
              <Globe className="size-3 text-stone-400" />
              <span>English</span>
              <ChevronDown className="size-3 text-stone-400" />
            </button> */}
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="size-3" />
              <span>Made in Bangkok</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

function MarketingFooterMobile({
  orgHref,
  brandName,
  initials,
}: {
  orgHref: CustomerOrganizationContextValue["orgHref"];
  brandName: string;
  initials: string;
}) {
  const sections = marketingSections(orgHref);
  return (
    <footer className="border-t border-border bg-muted/30 lg:hidden">
      <div className="px-6 py-8">
        <BrandLogo homeTo={orgHref("")} brandName={brandName} initials={initials} />

        <div className="mt-6 divide-y divide-border">
          {sections.map((section) => (
            <details key={section.title} className="group py-3">
              <summary className="flex cursor-pointer items-center justify-between list-none">
                <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  {section.title}
                </span>
                <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <ul className="mt-3 space-y-2 pb-1">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-muted-foreground hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>

        <p className="mt-6 text-[11px] text-muted-foreground">
          © {new Date().getFullYear()} {brandName}.
        </p>
      </div>
    </footer>
  );
}

function AppFooter({
  orgHref,
  brandName,
}: {
  orgHref: CustomerOrganizationContextValue["orgHref"];
  brandName: string;
}) {
  return (
    <footer className="hidden border-t border-border bg-background lg:block">
      <div className="mx-auto max-w-7xl px-6 py-4 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} {brandName}</span>
            <span className="hidden text-border sm:inline">·</span>
            <Link
              to={orgHref("terms")}
              className="transition-colors hover:text-foreground"
            >
              Terms
            </Link>
            <Link
              to={orgHref("privacy")}
              className="transition-colors hover:text-foreground"
            >
              Privacy
            </Link>
            <Link
              to={orgHref("cookies")}
              className="transition-colors hover:text-foreground"
            >
              Cookies
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">Need help?</span>
            <Link
              to={orgHref("contact")}
              className="flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary/90"
            >
              Contact us
              <ChevronRight className="size-3" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function SiteFooter({ variant }: SiteFooterProps) {
  const { orgHref, organization, organizationCode } = useCustomerOrganization();
  const brandName = customerOrganizationDisplayName(
    organization,
    organizationCode,
  );
  const initials = customerOrganizationInitials(brandName);
  if (variant === "app") {
    return <AppFooter orgHref={orgHref} brandName={brandName} />;
  }
  return (
    <>
      <MarketingFooterDesktop
        orgHref={orgHref}
        brandName={brandName}
        initials={initials}
      />
      <MarketingFooterMobile
        orgHref={orgHref}
        brandName={brandName}
        initials={initials}
      />
    </>
  );
}
