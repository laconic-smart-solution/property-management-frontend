import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  cn,
} from "@repo/ui";
import type { CustomerExploreListingMode } from "@customer-app/features/explore/lib/customer-explore-unit-filter";
import { exploreLocationOptionsFromCities } from "@customer-app/features/explore/lib/explore-filters";
import { sortedCustomerUnitTypes } from "@customer-app/features/explore/lib/explore-unit-types";
import { appHref } from "@customer-app/shared/lib/app-href";
import { useExploreCatalogBundle } from "@customer-app/shared/queries/customer-explore.query";

const MODES: Array<{ value: CustomerExploreListingMode; label: string; hint: string }> = [
  { value: "book", label: "Book", hint: "By the hour or day" },
  { value: "rent", label: "Rent", hint: "Monthly / virtual office" },
];

/** Hero search: picks a mode, city and type, then opens Explore with those filters applied. */
export function LandingQuickSearch({ className }: { className?: string }) {
  const navigate = useNavigate();
  const catalog = useExploreCatalogBundle();
  const [mode, setMode] = useState<CustomerExploreListingMode>("book");
  const [cityId, setCityId] = useState("all");
  const [typeId, setTypeId] = useState("all");
  const [keyword, setKeyword] = useState("");

  const cities = useMemo(
    () => exploreLocationOptionsFromCities(catalog.data?.cities ?? []).cities,
    [catalog.data?.cities],
  );
  const unitTypes = useMemo(
    () => sortedCustomerUnitTypes(catalog.data?.unitTypes),
    [catalog.data?.unitTypes],
  );

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (mode === "rent") params.set("mode", "rent");
    if (keyword.trim()) params.set("q", keyword.trim());
    if (cityId !== "all") params.set("city", cityId);
    if (typeId !== "all") params.set("type", typeId);
    const qs = params.toString();
    navigate(`${appHref("explore/units")}${qs ? `?${qs}` : ""}`);
  }

  return (
    <form
      onSubmit={onSubmit}
      className={cn(
        "w-full rounded-2xl border border-border bg-card p-3 text-left text-card-foreground shadow-xl sm:p-4",
        className,
      )}
      aria-label="Find a space"
    >
      <div
        role="radiogroup"
        aria-label="Listing type"
        className="inline-flex rounded-xl bg-muted p-1"
      >
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={mode === m.value}
            onClick={() => setMode(m.value)}
            className={cn(
              "rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors",
              mode === m.value
                ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {m.label}
          </button>
        ))}
        <span className="hidden items-center px-3 text-xs text-muted-foreground sm:flex">
          {MODES.find((m) => m.value === mode)?.hint}
        </span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto]">
        <label className="relative block">
          <span className="sr-only">Search by name</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Name or building…"
            className="h-11 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/30"
          />
        </label>

        <Select value={cityId} onValueChange={setCityId} disabled={catalog.isPending}>
          <SelectTrigger className="h-11 w-full rounded-xl" aria-label="City">
            <SelectValue placeholder="Any city" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any city</SelectItem>
            {cities.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={typeId} onValueChange={setTypeId} disabled={catalog.isPending}>
          <SelectTrigger className="h-11 w-full rounded-xl" aria-label="Space type">
            <SelectValue placeholder="Any space type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any space type</SelectItem>
            {unitTypes.map((t) => (
              <SelectItem key={t.id} value={String(t.id)}>
                {t.type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button type="submit" size="lg" className="h-11 rounded-xl px-6 sm:col-span-2 lg:col-span-1">
          Find spaces
        </Button>
      </div>
    </form>
  );
}
