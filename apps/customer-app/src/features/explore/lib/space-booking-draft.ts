/**
 * Guest booking draft: when a visitor picks a date/time and is sent to sign in, we keep the
 * selection in sessionStorage so they come back to the review step instead of re-picking.
 */
export type SpaceBookingDraft = {
  startDate: string;
  endDate: string;
  startMinutes: number;
  endMinutes: number;
};

const keyFor = (unitId: string) => `customer-space-booking-draft:${unitId}`;

export function saveSpaceBookingDraft(unitId: string, draft: SpaceBookingDraft): void {
  try {
    sessionStorage.setItem(keyFor(unitId), JSON.stringify(draft));
  } catch {
    /* storage unavailable — draft is a convenience only */
  }
}

export function readSpaceBookingDraft(unitId: string): SpaceBookingDraft | null {
  try {
    const raw = sessionStorage.getItem(keyFor(unitId));
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<SpaceBookingDraft>;
    if (
      typeof v.startDate === "string" &&
      typeof v.endDate === "string" &&
      typeof v.startMinutes === "number" &&
      typeof v.endMinutes === "number"
    ) {
      return v as SpaceBookingDraft;
    }
  } catch {
    /* ignore corrupt draft */
  }
  return null;
}

export function clearSpaceBookingDraft(unitId: string): void {
  try {
    sessionStorage.removeItem(keyFor(unitId));
  } catch {
    /* ignore */
  }
}
