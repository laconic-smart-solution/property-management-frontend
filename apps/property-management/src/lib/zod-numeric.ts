import { z } from "zod";

/** Text inputs submit strings; validate then parse to number. */
export function zFieldNumber(min: number, message?: string) {
  return z
    .string()
    .refine((s) => {
      const n = Number(String(s).trim());
      return Number.isFinite(n) && n >= min;
    }, { message: message ?? `Must be a number ≥ ${min}` })
    .transform((s) => Number(String(s).trim()));
}
