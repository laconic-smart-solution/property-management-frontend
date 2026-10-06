import { ChevronDown, ChevronRight } from "lucide-react";
import { appHref } from "@customer-app/shared/lib/app-href";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

const BRAND_NAME = "Customer portal";
const BRAND_INITIALS = "CP";

type SiteFooterProps = {
  variant: "marketing" | "app";
};

type FooterSection = {
  title: string;
  links: Array<{ label: string; to: string }>;
};

function marketingSections(): FooterSection[] {
  return [
    {
      title: "Company",
      links: [
        { label: "About us", to: appHref("about") },
        { label: "Contact us", to: appHref("contact") },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Terms of service", to: appHref("terms") },
        { label: "Privacy policy", to: appHref("privacy") },
        { label: "Cookie policy", to: appHref("cookies") },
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
  brandName,
  initials,
}: {
  brandName: string;
  initials: string;
}) {
  const sections = marketingSections();
  return (
    <footer className="hidden border-t border-border bg-muted/30 lg:block">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <BrandLogo homeTo={appHref("")} brandName={brandName} initials={initials} />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
              Your workspace, beautifully managed. Book, manage, and pay for
              co-working spaces, meeting rooms, and private offices with ease.
            </p>
          </div>
          {sections.map((section) => (
            <div key={section.title} className="lg:col-span-2">
              <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
              <ul className="mt-4 space-y-3">
                {section.links.map((link) => (
                  <FooterLink key={link.to} to={link.to}>
                    {link.label}
                  </FooterLink>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}

function MarketingFooterMobile({
  brandName,
  initials,
}: {
  brandName: string;
  initials: string;
}) {
  const sections = marketingSections();
  return (
    <footer className="border-t border-border bg-muted/30 lg:hidden">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <BrandLogo homeTo={appHref("")} brandName={brandName} initials={initials} />
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Your workspace, beautifully managed.
        </p>
        <div className="mt-6 space-y-2">
          {sections.map((section) => (
            <details key={section.title} className="group rounded-lg border border-border bg-background">
              <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5 text-sm font-semibold text-foreground">
                {section.title}
                <ChevronDown className="size-4 text-muted-foreground transition group-open:rotate-180" />
              </summary>
              <ul className="space-y-2 border-t border-border px-3 py-3">
                {section.links.map((link) => (
                  <FooterLink key={link.to} to={link.to}>
                    {link.label}
                  </FooterLink>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </div>
    </footer>
  );
}

function AppFooter({ brandName }: { brandName: string }) {
  return (
    <footer className="border-t border-border bg-muted/20">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} {brandName}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            to={appHref("terms")}
            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Terms
          </Link>
          <Link
            to={appHref("privacy")}
            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Privacy
          </Link>
          <Link
            to={appHref("contact")}
            className="flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary/90"
          >
            Contact us
            <ChevronRight className="size-3" />
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function SiteFooter({ variant }: SiteFooterProps) {
  const brandName = BRAND_NAME;
  const initials = BRAND_INITIALS;
  if (variant === "app") {
    return <AppFooter brandName={brandName} />;
  }
  return (
    <>
      <MarketingFooterDesktop brandName={brandName} initials={initials} />
      <MarketingFooterMobile brandName={brandName} initials={initials} />
    </>
  );
}
