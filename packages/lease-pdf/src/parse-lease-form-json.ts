import type { LeaseFormData } from "./generate-lease-pdf";

/** Parses stored `formDataJson` from the TNNT lease contract API for PDF generation. */
export function parseLeaseFormJsonForPdf(json: string | undefined | null): LeaseFormData | null {
  if (json == null || String(json).trim() === "") return null;
  try {
    return JSON.parse(String(json)) as LeaseFormData;
  } catch {
    return null;
  }
}
