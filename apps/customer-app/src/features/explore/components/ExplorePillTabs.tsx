import type { CSSProperties } from "react";
import {
  exploreAccentPillStyle,
  parseHexColor,
} from "@customer-app/features/explore/lib/explore-pill-colors";
import { cn } from "@customer-app/lib/cn";

export type ExplorePillTabDef = {
  value: string;
  label: string;
  /** Omit for primary-styled “All” tab. */
  accentHex?: string;
};

type ExplorePillTabsProps = {
  tabs: ExplorePillTabDef[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
};

export function ExplorePillTabs({
  tabs,
  value,
  onChange,
  ariaLabel = "Filter",
}: ExplorePillTabsProps) {
  return (
    <div
      className="-mx-1 flex gap-2 overflow-x-auto pb-1"
      role="tablist"
      aria-label={ariaLabel}
    >
      {tabs.map((tab) => {
        const active = value === tab.value;
        const accent = tab.accentHex?.trim();
        const accentOk = Boolean(accent && parseHexColor(accent));
        const accentStyle = accentOk
          ? exploreAccentPillStyle(accent, active)
          : null;
        const usePrimary = !accentOk;

        const style = accentStyle
          ? ({
              borderColor: accentStyle.borderColor,
              backgroundColor: accentStyle.backgroundColor,
              ...(accentStyle.color ? { color: accentStyle.color } : {}),
            } satisfies CSSProperties)
          : undefined;

        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              usePrimary &&
                (active
                  ? "border-primary bg-primary/15 text-primary shadow-sm"
                  : "border-border/90 bg-muted/40 text-muted-foreground hover:bg-muted/60"),
              accentOk &&
                active &&
                "shadow-sm",
              accentOk && !active && "text-foreground",
            )}
            style={accentOk ? style : undefined}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
