import { Link, useLocation } from "react-router-dom";
import { cn } from "@customer-app/lib/cn";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

type ExploreHubNavProps = {
  className?: string;
};

export function ExploreHubNav({ className }: ExploreHubNavProps) {
  const { orgHref } = useCustomerOrganization();
  const links = [
    { to: orgHref("explore/units"), label: "All units" },
    { to: orgHref("explore/projects"), label: "Projects" },
    { to: orgHref("explore/buildings"), label: "Buildings" },
  ] as const;

  const { pathname } = useLocation();
  return (
    <nav
      className={cn(
        "-mx-1 flex flex-wrap gap-1.5 overflow-x-auto pb-0.5",
        className,
      )}
      aria-label="Explore navigation"
    >
      {links.map((item) => {
        const active =
          pathname === item.to ||
          (item.to !== orgHref("explore/units") &&
            pathname.startsWith(`${item.to}/`));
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
