import { Link, useLocation } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useBreadcrumbCurrentLabelValue } from "@customer-app/features/shell/components/BreadcrumbLabelContext";
import { cn } from "@customer-app/lib/cn";
import {
  customerBreadcrumbsForPath,
  type CustomerBreadcrumb,
} from "@customer-app/features/shell/lib/customer-breadcrumbs";

function CrumbItem({
  crumb,
  isLast,
}: {
  crumb: CustomerBreadcrumb;
  isLast: boolean;
}) {
  if (isLast || !crumb.href) {
    return (
      <span
        className="font-medium text-foreground"
        aria-current={isLast ? "page" : undefined}
      >
        {crumb.label}
      </span>
    );
  }
  return (
    <Link
      to={crumb.href}
      className="text-muted-foreground transition-colors hover:text-foreground"
    >
      {crumb.label}
    </Link>
  );
}

export function SiteBreadcrumb({ className }: { className?: string }) {
  const { pathname } = useLocation();
  const currentLabel = useBreadcrumbCurrentLabelValue();
  const items = customerBreadcrumbsForPath(pathname).map((crumb, index, all) =>
    index === all.length - 1 && currentLabel
      ? { ...crumb, label: currentLabel, href: undefined }
      : crumb,
  );
  // Top-level pages ([Home, Page]) are reachable from the main navigation, so
  // breadcrumbs only appear once the user is two or more levels deep.
  if (items.length <= 2) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(" bg-background", className)}
    >
      <ol className="flex flex-wrap items-center gap-1 px-4 py-2.5 text-sm sm:px-6 lg:px-8">
        {items.map((crumb, index) => (
          <li key={`${crumb.label}-${index}`} className="flex items-center gap-1">
            {index > 0 ? (
              <ChevronRight
                className="size-3.5 shrink-0 text-muted-foreground/70"
                aria-hidden
              />
            ) : null}
            <CrumbItem crumb={crumb} isLast={index === items.length - 1} />
          </li>
        ))}
      </ol>
    </nav>
  );
}
