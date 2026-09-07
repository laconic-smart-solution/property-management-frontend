import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  Headphones,
  HelpCircle,
  Loader2,
  Search,
} from "lucide-react";
import { Button, Input, cn } from "@repo/ui";
import { customerOrganizationInitials } from "@customer-app/shared/lib/customer-org-brand";
import { useCustomerOrganizationsDirectory } from "@customer-app/shared/queries/customer-org-directory.query";
import type { CustomerOrganizationDto } from "@customer-app/shared/types/customer-organization.types";

function organizationCardSubtitle(org: CustomerOrganizationDto): string {
  const addr = org.registeredAddress?.trim();
  if (addr) {
    const firstLine = addr.split(/\r?\n/)[0]?.trim();
    if (firstLine) return firstLine;
  }
  const email = org.contactEmail?.trim();
  if (email) return email;
  const phone = org.contactPhone?.trim();
  if (phone) return phone;
  return "Member workspace and bookings";
}

const ACCENT_BG = [
  "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-100",
  "bg-sky-100 text-sky-900 dark:bg-sky-950/50 dark:text-sky-100",
  "bg-violet-100 text-violet-900 dark:bg-violet-950/50 dark:text-violet-100",
  "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-100",
  "bg-rose-100 text-rose-900 dark:bg-rose-950/50 dark:text-rose-100",
  "bg-indigo-100 text-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-100",
];

export function CustomerRootPage() {
  const [search, setSearch] = useState("");
  const directoryQuery = useCustomerOrganizationsDirectory();

  useEffect(() => {
    const previous = document.title;
    document.title = "Select your organization";
    return () => {
      document.title = previous;
    };
  }, []);

  const organizations = useMemo(() => {
    const items = directoryQuery.data?.items ?? [];
    return items.filter(
      (o) => typeof o.code === "string" && o.code.trim().length > 0,
    );
  }, [directoryQuery.data?.items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return organizations;
    return organizations.filter((o) => {
      const name = (o.name ?? "").toLowerCase();
      const code = (o.code ?? "").toLowerCase();
      return name.includes(q) || code.includes(q);
    });
  }, [organizations, search]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2 font-semibold tracking-tight text-foreground"
            aria-label="HIVIC"
          >
            <img
              src="/hivic-wordmark.png"
              alt="HIVIC"
              className="h-6 w-auto object-contain dark:hidden"
            />
            <img
              src="/hivic-wordmark-dark.png"
              alt="HIVIC"
              className="hidden h-6 w-auto object-contain dark:block"
            />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-3" aria-label="Help">
            <a
              href="#directory"
              className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:text-sm"
            >
              <HelpCircle className="size-4 shrink-0 opacity-80" />
              <span className="hidden sm:inline">Help</span>
            </a>
            <a
              href="#directory"
              className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:text-sm"
            >
              <Headphones className="size-4 shrink-0 opacity-80" />
              <span className="hidden sm:inline">Support</span>
            </a>
          </nav>
        </div>
      </header>

      <main id="directory" className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Welcome back
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Select your organization to continue. If you don&apos;t see your
              company, contact your administrator for the correct link.
            </p>
          </div>

          <div className="mx-auto mt-10 max-w-xl">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search organizations…"
                className="h-12 rounded-2xl border-border bg-card pl-10 pr-4 shadow-sm"
                aria-label="Search organizations"
                autoComplete="off"
              />
            </div>
          </div>

          {directoryQuery.isPending ? (
            <div className="mt-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="size-8 animate-spin text-primary" />
              <p className="text-sm">Loading organizations…</p>
            </div>
          ) : directoryQuery.isError ? (
            <div className="mx-auto mt-16 max-w-md rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-8 text-center">
              <p className="font-medium text-foreground">
                Couldn&apos;t load organizations
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {directoryQuery.error instanceof Error
                  ? directoryQuery.error.message
                  : "Check your connection and try again."}
              </p>
              <Button
                type="button"
                className="mt-4"
                onClick={() => void directoryQuery.refetch()}
              >
                Retry
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="mx-auto mt-16 max-w-md rounded-2xl border border-border bg-muted/30 px-6 py-10 text-center">
              <p className="font-medium text-foreground">
                {organizations.length === 0
                  ? "No organizations available"
                  : "No matching organizations"}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {organizations.length === 0
                  ? "Your server returned an empty directory. Ask an admin to confirm organizations exist."
                  : "Try a different search, or clear the filter."}
              </p>
              {organizations.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4"
                  onClick={() => setSearch("")}
                >
                  Clear search
                </Button>
              ) : null}
            </div>
          ) : (
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((org, index) => {
                const code = org.code!.trim();
                const label =
                  org.name?.trim() || code.replace(/-/g, " ");
                const initials = customerOrganizationInitials(
                  org.name?.trim() || code,
                );
                const accent = ACCENT_BG[index % ACCENT_BG.length]!;
                return (
                  <li key={org.id ?? code}>
                    <article
                      className={cn(
                        "flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md",
                      )}
                    >
                      <div className="flex flex-col items-center text-center">
                        <div
                          className={cn(
                            "flex size-12 items-center justify-center rounded-xl text-sm font-bold",
                            accent,
                          )}
                        >
                          {initials}
                        </div>
                        <h2 className="mt-3 text-base font-semibold leading-snug text-foreground">
                          {label}
                        </h2>
                        <p className="mt-2 line-clamp-3 min-h-[3.5rem] text-xs leading-relaxed text-muted-foreground">
                          {organizationCardSubtitle(org)}
                        </p>
                        <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground/90">
                          {code}
                        </p>
                      </div>
                      <div className="mt-5 flex flex-1 flex-col justify-end">
                        <Button
                          asChild
                          className="w-full gap-2 rounded-xl bg-[#E7AE59] text-[#5c4217] shadow-none hover:bg-[#d9a042] dark:text-[#2d1f0b]"
                        >
                          <Link to={`/${encodeURIComponent(code)}/login`}>
                            Continue
                            <ArrowRight className="size-4" aria-hidden />
                          </Link>
                        </Button>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </main>

      <footer className="border-t border-border bg-muted/20 py-8">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Ai PMS. After you choose an
            organization, use its links for terms and privacy policies.
          </p>
        </div>
      </footer>
    </div>
  );
}
