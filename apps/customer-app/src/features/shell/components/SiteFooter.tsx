import {
  Apple,
  ChevronDown,
  ChevronRight,
  Facebook,
  Globe,
  Instagram,
  Linkedin,
  MapPin,
  Play,
  Twitter,
} from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

type SiteFooterProps = {
  variant: "marketing" | "app";
};

type FooterSection = {
  title: string;
  links: Array<{ label: string; to: string }>;
};

const MARKETING_SECTIONS: FooterSection[] = [
  {
    title: "Product",
    links: [
      { label: "Explore spaces", to: "/explore/floors" },
      { label: "Book a space", to: "/explore/floors" },
      { label: "For members", to: "/dashboard" },
      { label: "Pricing", to: "/#pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", to: "/about" },
      { label: "Careers", to: "/careers" },
      { label: "Blog", to: "/blog" },
      { label: "Partners", to: "/partners" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Help center", to: "/help" },
      { label: "Contact us", to: "/contact" },
      { label: "FAQ", to: "/faq" },
      { label: "Community", to: "/community" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of service", to: "/terms" },
      { label: "Privacy policy", to: "/privacy" },
      { label: "Cookie policy", to: "/cookies" },
    ],
  },
];

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <li>
      <Link
        to={to}
        className="text-sm text-stone-600 transition-colors hover:text-stone-900"
      >
        {children}
      </Link>
    </li>
  );
}

function SocialLink({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: typeof Instagram;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="flex size-9 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 transition-all hover:border-[#E7AE59] hover:bg-[#FDF6EB] hover:text-[#8B6520]"
    >
      <Icon className="size-4" />
    </a>
  );
}

function BrandLogo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <div className="flex size-8 items-center justify-center rounded-lg bg-[#E7AE59]">
        <span className="text-sm font-bold text-white">P</span>
      </div>
      <span className="text-base font-semibold text-stone-900">PropManager</span>
    </Link>
  );
}

function MarketingFooterDesktop() {
  return (
    <footer className="hidden border-t border-stone-200 bg-stone-50 lg:block">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <BrandLogo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-stone-500">
              Your workspace, beautifully managed. Book, manage, and pay for
              co-working spaces, meeting rooms, and private offices with ease.
            </p>
            <div className="mt-6 flex gap-2">
              <a href="#" className="inline-block">
                <div className="rounded-lg border border-stone-200 bg-white px-3 py-2 transition-colors hover:border-stone-300">
                  <div className="flex items-center gap-2">
                    <Apple className="size-5 text-stone-900" />
                    <div className="text-left">
                      <p className="text-[9px] text-stone-500">Download on</p>
                      <p className="text-xs font-semibold text-stone-900">
                        App Store
                      </p>
                    </div>
                  </div>
                </div>
              </a>
              <a href="#" className="inline-block">
                <div className="rounded-lg border border-stone-200 bg-white px-3 py-2 transition-colors hover:border-stone-300">
                  <div className="flex items-center gap-2">
                    <Play className="size-5 text-stone-900" />
                    <div className="text-left">
                      <p className="text-[9px] text-stone-500">Get it on</p>
                      <p className="text-xs font-semibold text-stone-900">
                        Google Play
                      </p>
                    </div>
                  </div>
                </div>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 md:grid-cols-4 lg:col-span-8">
            {MARKETING_SECTIONS.map((section) => (
              <div key={section.title}>
                <h3 className="text-[11px] font-semibold uppercase tracking-widest text-stone-400">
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

        <div className="mt-10 flex flex-col items-start justify-between gap-6 border-t border-stone-200 pt-8 lg:flex-row lg:items-center">
          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-stone-400">
              Stay connected
            </h3>
            <div className="mt-3 flex items-center gap-2">
              <SocialLink href="#" icon={Instagram} label="Instagram" />
              <SocialLink href="#" icon={Facebook} label="Facebook" />
              <SocialLink href="#" icon={Twitter} label="Twitter / X" />
              <SocialLink href="#" icon={Linkedin} label="LinkedIn" />
            </div>
          </div>

          <div className="w-full max-w-sm">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-stone-400">
              Get updates
            </h3>
            <form className="mt-3 flex gap-2">
              <input
                type="email"
                aria-label="Email for updates"
                placeholder="your@email.com"
                className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm placeholder-stone-400 focus:border-[#E7AE59] focus:outline-none focus:ring-2 focus:ring-[#E7AE59]/20"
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

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-stone-200 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-stone-500">
            © {new Date().getFullYear()} PropManager Co., Ltd. All rights
            reserved.
          </p>
          <div className="flex items-center gap-4">
            <button className="flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:border-stone-300">
              <Globe className="size-3 text-stone-400" />
              <span>English</span>
              <ChevronDown className="size-3 text-stone-400" />
            </button>
            <div className="flex items-center gap-1 text-xs text-stone-400">
              <MapPin className="size-3" />
              <span>Made in Bangkok</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

function MarketingFooterMobile() {
  return (
    <footer className="border-t border-stone-200 bg-stone-50 lg:hidden">
      <div className="px-6 py-8">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-lg bg-[#E7AE59]">
            <span className="text-xs font-bold text-white">P</span>
          </div>
          <span className="text-sm font-semibold text-stone-900">PropManager</span>
        </div>

        <div className="mt-6 divide-y divide-stone-200">
          {MARKETING_SECTIONS.map((section) => (
            <details key={section.title} className="group py-3">
              <summary className="flex cursor-pointer items-center justify-between list-none">
                <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                  {section.title}
                </span>
                <ChevronDown className="size-4 text-stone-400 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="mt-3 space-y-2 pb-1">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-stone-600 hover:text-stone-900"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-2">
          <SocialLink href="#" icon={Instagram} label="Instagram" />
          <SocialLink href="#" icon={Facebook} label="Facebook" />
          <SocialLink href="#" icon={Twitter} label="Twitter" />
        </div>

        <p className="mt-6 text-[11px] text-stone-400">
          © {new Date().getFullYear()} PropManager Co., Ltd.
        </p>
      </div>
    </footer>
  );
}

function AppFooter() {
  return (
    <footer className="hidden border-t border-stone-100 bg-white lg:block">
      <div className="mx-auto max-w-7xl px-6 py-4 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs text-stone-400">
            <span>© {new Date().getFullYear()} PropManager</span>
            <span className="text-stone-200">·</span>
            <Link to="/terms" className="transition-colors hover:text-stone-600">
              Terms
            </Link>
            <Link
              to="/privacy"
              className="transition-colors hover:text-stone-600"
            >
              Privacy
            </Link>
            <Link to="/help" className="transition-colors hover:text-stone-600">
              Help
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-stone-400">Need help?</span>
            <Link
              to="/support"
              className="flex items-center gap-1 text-xs font-medium text-[#E7AE59] transition-colors hover:text-[#D49A42]"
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
  if (variant === "app") {
    return <AppFooter />;
  }
  return (
    <>
      <MarketingFooterDesktop />
      <MarketingFooterMobile />
    </>
  );
}
