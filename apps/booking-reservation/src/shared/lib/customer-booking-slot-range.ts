/** Parse "HH:mm" to minutes from midnight; 24h, no rollover. */
export function slotToMinutes(hm: string): number | null {
  const m = hm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(min)) return null;
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

export function minutesToSlot(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = ((totalMinutes % 60) + 60) % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Half-open range [start, end): slot starts every `step` minutes. */
export function buildSlotsFromRange(startMin: number, endMin: number, step: number): string[] {
  if (endMin <= startMin || step <= 0) return [];
  const slots: string[] = [];
  for (let c = startMin; c < endMin; c += step) {
    slots.push(minutesToSlot(c));
  }
  return slots;
}

/**
 * Reverse of buildSlotsFromRange when slots are evenly spaced.
 * Non-uniform intervals fall back to min gap and may need user adjustment (preview shows result).
 */
export function slotsToRangeFields(slots: string[]): {
  start: string;
  end: string;
  step: number;
  evenlySpaced: boolean;
} {
  const mins = slots
    .map((s) => slotToMinutes(s.trim()))
    .filter((m): m is number => m != null)
    .sort((a, b) => a - b);
  if (mins.length === 0) {
    return { start: "09:00", end: "10:00", step: 60, evenlySpaced: true };
  }
  if (mins.length === 1) {
    const s = mins[0];
    return { start: minutesToSlot(s), end: minutesToSlot(s + 60), step: 60, evenlySpaced: true };
  }
  const gaps: number[] = [];
  for (let i = 1; i < mins.length; i++) {
    gaps.push(mins[i] - mins[i - 1]);
  }
  const firstGap = gaps[0];
  const evenlySpaced = gaps.every((g) => g === firstGap);
  const last = mins[mins.length - 1];
  if (evenlySpaced && firstGap > 0) {
    return {
      start: minutesToSlot(mins[0]),
      end: minutesToSlot(last + firstGap),
      step: firstGap,
      evenlySpaced: true,
    };
  }
  const positiveGaps = gaps.filter((g) => g > 0);
  const minGap = positiveGaps.length > 0 ? Math.min(...positiveGaps) : 60;
  return {
    start: minutesToSlot(mins[0]),
    end: minutesToSlot(last + minGap),
    step: minGap > 0 ? minGap : 60,
    evenlySpaced: false,
  };
}

/**
 * Half-open window [start, end) from stored slot keys.
 * Pass unit slot length (minutes) when slots are start-only (e.g. one key for a 2h minimum).
 */
export function resolveBookingSlotsTimeWindow(
  slots: string[],
  slotMinutes?: number | null,
): { start: string; end: string; durationMinutes: number } | null {
  const sorted = [...slots]
    .map((s) => s.trim())
    .filter(Boolean)
    .sort();
  if (sorted.length === 0) return null;

  const step =
    slotMinutes != null && Number.isFinite(slotMinutes) && slotMinutes > 0
      ? Math.round(slotMinutes)
      : null;

  if (step != null) {
    const mins = sorted
      .map((s) => slotToMinutes(s))
      .filter((m): m is number => m != null)
      .sort((a, b) => a - b);
    if (mins.length === 0) return null;
    const startMin = mins[0]!;
    const lastStart = mins[mins.length - 1]!;
    const endMin = lastStart + step;
    return {
      start: minutesToSlot(startMin),
      end: minutesToSlot(endMin),
      durationMinutes: endMin - startMin,
    };
  }

  const r = slotsToRangeFields(sorted);
  const startM = slotToMinutes(r.start);
  const endM = slotToMinutes(r.end);
  if (startM == null || endM == null) return null;
  return {
    start: r.start,
    end: r.end,
    durationMinutes: endM - startM,
  };
}
