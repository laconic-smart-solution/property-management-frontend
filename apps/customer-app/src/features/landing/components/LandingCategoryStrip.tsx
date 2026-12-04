import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CalendarDays,
  Globe,
  LayoutGrid,
  Laptop,
  Presentation,
} from "lucide-react";
import { Skeleton } from "@repo/ui";
import {
  normalizeUnitTypeKey,
  sortedCustomerUnitTypes,
} from "@customer-app/features/explore/lib/explore-unit-types";
import { appHref } from "@customer-app/shared/lib/app-href";
import { useExploreCatalogBundle } from "@customer-app/shared/queries/customer-explore.query";

function iconFor(label: string) {
  const key = normalizeUnitTypeKey(label);
  if (key.includes("desk")) return Laptop;
  if (key.includes("meeting") || key.includes("conference")) return Presentation;
  if (key.includes("office")) return Building2;
  if (key.includes("event")) return CalendarDays;
  if (key.includes("virtual")) return Globe;
  return LayoutGrid;
}

/** Quick links built from the live catalog's unit types (so labels always match what exists). */
export function LandingCategoryStrip() {
  const catalog = useExploreCatalogBundle();
  const types = useMemo(
    () => sortedCustomerUnitTypes(catalog.data?.unitTypes).slice(0, 6),
    [catalog.data?.unitTypes],
  );

  if (catalog.isPending) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
    );
  }
  if (types.length === 0) return null;

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {types.map((t) => {
        const label = t.type ?? "Space";
        const Icon = iconFor(label);
        return (
          <li key={t.id}>
            <Link
              to={`${appHref("explore/units")}?type=${t.id}`}
              className="group flex h-full flex-col items-start gap-3 rounded-2xl border border-border bg-card p-4 transition hover:border-primary/40 hover:shadow-md"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="text-sm font-semibold text-foreground">{label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
