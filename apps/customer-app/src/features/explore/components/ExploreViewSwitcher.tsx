import { Link } from "react-router-dom";
import { LayoutGrid, Map, ShoppingCart } from "lucide-react";
import { cn } from "@customer-app/lib/cn";
import { appHref } from "@customer-app/shared/lib/app-href";

type ExploreViewKey = "list" | "floor-plan" | "multi";

const VIEWS: Array<{
  key: ExploreViewKey;
  label: string;
  to: string;
  icon: typeof Map;
}> = [
  { key: "list", label: "List", to: appHref("explore/units"), icon: LayoutGrid },
  { key: "floor-plan", label: "Floor plans", to: appHref("explore/floor-plan"), icon: Map },
  { key: "multi", label: "Book multiple", to: appHref("bookings/new"), icon: ShoppingCart },
];

/** Switch between the three ways to find a space: list, floor plan, or multi-space booking. */
export function ExploreViewSwitcher({
  active,
  className,
}: {
  active: ExploreViewKey;
  className?: string;
}) {
  return (
    <nav
      aria-label="Explore views"
      className={cn("inline-flex rounded-xl bg-muted p-1", className)}
    >
      {VIEWS.map(({ key, label, to, icon: Icon }) => (
        <Link
          key={key}
          to={to}
          aria-current={active === key ? "page" : undefined}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
            active === key
              ? "bg-card text-foreground shadow-sm ring-1 ring-border"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="size-3.5" aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}
