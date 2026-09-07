/**
 * Canvas fillStyle/strokeStyle can't resolve `var(--x)` the way a DOM element's
 * style can, so chart.js needs the computed hex, not the custom-property string.
 */
export function resolveCssVar(varName: string, fallbackHex: string): string {
  if (typeof window === "undefined") return fallbackHex;
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  return value || fallbackHex;
}
