/** Thai-style company tax ID: empty or exactly 13 digits. */
export function companyTaxIdFieldError(raw: string): string | undefined {
  const t = raw.trim();
  if (!t) return undefined;
  if (!/^\d{13}$/.test(t)) {
    return "Company tax ID must be exactly 13 digits (or leave blank).";
  }
  return undefined;
}

export function companyTaxIdForApi(raw: string): string | null {
  const t = raw.trim();
  return t || null;
}

/** Normalize stored value for the digit-only tax ID field. */
export function companyTaxIdDigitsOnly(raw: string | undefined | null): string {
  return (raw ?? "").replace(/\D/g, "").slice(0, 13);
}
