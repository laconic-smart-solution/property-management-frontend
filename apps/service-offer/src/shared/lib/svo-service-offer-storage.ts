import type { SvoServiceOffer } from "@service-offer/shared/types/svo-api.types";

export const SVO_MOCK_STORAGE_KEY = "pm-fe-service-offers-v1";
export const SVO_MOCK_EVENT = "pm-fe-service-offers-changed";

function parseStored(raw: string | null): SvoServiceOffer[] | null {
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed as SvoServiceOffer[];
  } catch {
    return null;
  }
}

export function readServiceOffers(): SvoServiceOffer[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(SVO_MOCK_STORAGE_KEY);
  if (raw === null) {
    localStorage.setItem(SVO_MOCK_STORAGE_KEY, JSON.stringify([]));
    return [];
  }
  return parseStored(raw) ?? [];
}

export function writeServiceOffers(services: SvoServiceOffer[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SVO_MOCK_STORAGE_KEY, JSON.stringify(services));
  window.dispatchEvent(new Event(SVO_MOCK_EVENT));
}
