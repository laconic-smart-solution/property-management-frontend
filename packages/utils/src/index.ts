/** Trim and collapse internal whitespace */
export function normalizeText(input: string): string {
  return input.trim().replace(/\s+/g, " ");
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
