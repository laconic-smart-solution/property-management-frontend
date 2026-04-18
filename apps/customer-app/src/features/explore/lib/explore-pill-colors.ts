/** Parse #RGB or #RRGGBB; returns null if not a simple hex color. */
export function parseHexColor(input: string | undefined): string | null {
  if (!input) return null;
  const v = input.trim();
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    const r = v[1]!;
    const g = v[2]!;
    const b = v[3]!;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v;
  return null;
}

/** Relative luminance 0–1; choose readable foreground for pill/badge text. */
export function contrastForegroundForBg(backgroundCss: string): string {
  const hex = parseHexColor(backgroundCss);
  if (!hex) return "hsl(var(--foreground))";
  const r = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const g = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const b = Number.parseInt(hex.slice(5, 7), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55 ? "#0a0a0a" : "#fafafa";
}

function rgbFromHex(hex: string): { r: number; g: number; b: number } | null {
  const h = parseHexColor(hex);
  if (!h) return null;
  return {
    r: Number.parseInt(h.slice(1, 3), 16),
    g: Number.parseInt(h.slice(3, 5), 16),
    b: Number.parseInt(h.slice(5, 7), 16),
  };
}

/**
 * Pill tab with colored border: light tint when inactive, stronger fill when active.
 * Omit `color` on inactive so `text-foreground` / theme classes apply.
 */
export function exploreAccentPillStyle(
  hexInput: string | undefined,
  active: boolean,
): { borderColor: string; backgroundColor: string; color?: string } | null {
  const hex = parseHexColor(hexInput);
  if (!hex) return null;
  const rgb = rgbFromHex(hex);
  if (!rgb) return null;
  if (active) {
    return {
      borderColor: hex,
      backgroundColor: `rgba(${rgb.r},${rgb.g},${rgb.b},0.34)`,
      color: contrastForegroundForBg(hex),
    };
  }
  return {
    borderColor: hex,
    backgroundColor: `rgba(${rgb.r},${rgb.g},${rgb.b},0.1)`,
  };
}
