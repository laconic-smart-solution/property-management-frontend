import { Link, useLocation } from "react-router-dom";
import { cn } from "@customer-app/lib/cn";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

type ExploreHubNavProps = {
  className?: string;
  /** Compact text links under the Browse spaces H1 (not primary pill chrome). */
  variant?: "pills" | "text";
};

export function ExploreHubNav({
  className,
  variant = "pills",
}: ExploreHubNavProps) {
  const { orgHref } = useCustomerOrganization();
  const links = [
    { to: orgHref("explore/units"), label: "All spaces" },
    { to: orgHref("explore/projects"), label: "Projects" },
    { to: orgHref("explore/buildings"), label: "Buildings" },
  ] as const;

  const { pathname } = useLocation();
  const text = variant === "text";

  return (
    <nav
      className={cn(
        text
          ? "flex flex-wrap items-center gap-x-1 gap-y-1 text-xs text-muted-foreground"
          : "-mx-1 flex flex-wrap gap-1.5 overflow-x-auto pb-0.5",
        className,
      )}
      aria-label="Explore navigation"
    >
      {links.map((item, index) => {
        const active =
          pathname === item.to ||
          (item.to !== orgHref("explore/units") &&
            pathname.startsWith(`${item.to}/`));
        if (text) {
          return (
            <span key={item.to} className="inline-flex items-center gap-x-1">
              {index > 0 ? (
                <span className="text-muted-foreground/50" aria-hidden>
                  ·
                </span>
              ) : null}
              <Link
                to={item.to}
                className={cn(
                  "transition-colors hover:text-foreground",
                  active
                    ? "font-medium text-foreground"
                    : "text-muted-foreground",
                )}
              >
                {item.label}
              </Link>
            </span>
          );
        }
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              active
                ? "border-primary bg-primary/15 text-primary"
                : "border-transparent bg-muted/60 text-muted-foreground hover:bg-muted",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
