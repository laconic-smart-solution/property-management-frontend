import { CARD_VARIANTS, CARD_VARIANT_ORDER } from "../catalog/card-variants";

export default function WidgetChrome({
  label,
  onRemove,
  showControls,
  variant,
  availableVariants = [],
  onSetVariant,
  children,
}) {
  const hasSizeChoice = showControls && availableVariants.length > 1;

  return (
    <div className="widget-chrome" title={showControls ? `Drag ${label}` : undefined}>
      {showControls ? (
        <div className="widget-chrome-controls">
          {hasSizeChoice ? (
            <div className="widget-size-picker" role="group" aria-label={`${label} size`}>
              {CARD_VARIANT_ORDER.filter((key) => availableVariants.includes(key)).map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`widget-size-btn${variant === key ? " is-active" : ""}`}
                  onClick={() => onSetVariant?.(key)}
                  title={`${CARD_VARIANTS[key].label} size`}
                  aria-pressed={variant === key}
                >
                  {CARD_VARIANTS[key].label}
                </button>
              ))}
            </div>
          ) : null}
          <button className="widget-chrome-remove" onClick={onRemove} title={`Remove ${label}`} aria-label={`Remove ${label}`}>
            ✕
          </button>
        </div>
      ) : null}
      <div className="widget-chrome-body">{children}</div>
    </div>
  );
}
