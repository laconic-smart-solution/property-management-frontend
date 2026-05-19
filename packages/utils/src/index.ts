/** Trim and collapse internal whitespace */
export function normalizeText(input: string): string {
  return input.trim().replace(/\s+/g, " ");
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Generates a UUID v4. Uses `crypto.randomUUID` when available (secure contexts);
 * falls back to `Math.random` on HTTP / older browsers (e.g. LAN dev over http://192.168.x.x).
 */
export function createRandomId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}
