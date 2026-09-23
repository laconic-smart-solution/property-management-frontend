import type { ReactNode } from "react";
import { CARD_VARIANTS, CARD_VARIANT_ORDER, type CardVariantKey } from "../catalog/card-variants";

export default function WidgetChrome({
  label,
  onRemove,
  showControls,
  variant,
  availableVariants = [],
  onSetVariant,
  bare = false,
  children,
}: {
  label: string;
  onRemove: () => void;
  showControls: boolean;
  variant?: CardVariantKey;
  availableVariants?: CardVariantKey[];
  onSetVariant?: (variant: CardVariantKey) => void;
  /** Skip the outer border/background — for widgets that draw their own bordered sub-sections. */
  bare?: boolean;
  children: ReactNode;
}) {
  const hasSizeChoice = showControls && availableVariants.length > 1;

  return (
    <div
      className={`group relative flex h-full flex-col overflow-hidden rounded-[10px] ${showControls ? "cursor-move" : ""} ${
        bare ? "" : "border border-border bg-card"
      }`}
      title={showControls ? `Drag ${label}` : undefined}
    >
      {showControls ? (
        <div className="absolute top-1.5 right-1.5 z-[5] flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          {hasSizeChoice ? (
            <div
              className="flex items-center gap-0.5 rounded-md border border-border bg-card p-0.5 shadow-sm"
              role="group"
              aria-label={`${label} size`}
            >
              {CARD_VARIANT_ORDER.filter((key) => availableVariants.includes(key)).map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`h-[18px] min-w-[20px] cursor-pointer rounded px-1 text-[10px] font-semibold ${
                    variant === key
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                  onClick={() => onSetVariant?.(key)}
                  title={`${CARD_VARIANTS[key].label} size`}
                  aria-pressed={variant === key}
                >
                  {CARD_VARIANTS[key].label}
                </button>
              ))}
            </div>
          ) : null}
          <button
            type="button"
            className="flex size-[22px] cursor-pointer items-center justify-center rounded-md border border-border bg-card text-[11px] text-foreground shadow-sm hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
            onClick={onRemove}
            title={`Remove ${label}`}
            aria-label={`Remove ${label}`}
          >
            ✕
          </button>
        </div>
      ) : null}
      <div className="min-h-0 flex-1 overflow-auto p-2.5">{children}</div>
    </div>
  );
}
