const MINUTES_PER_HOUR = 60;

const roundTo2 = (value: number): number => Math.round(value * 100) / 100;

/** Per-minute scale aligned with DB (e.g. precision 14, scale 4). Avoids 100/h → 1.67/min → 100.2/h. */
const PER_MINUTE_SCALE = 10_000;

export const minuteToHourPrice = (pricePerMinute?: number | null): number => {
  if (pricePerMinute == null || !Number.isFinite(pricePerMinute)) return 0;
  return roundTo2(pricePerMinute * MINUTES_PER_HOUR);
};

/** Whole baht/hour (no decimals). Use when hourly rate is edited as an integer. */
export const minuteToHourPriceWhole = (pricePerMinute?: number | null): number => {
  if (pricePerMinute == null || !Number.isFinite(pricePerMinute)) return 0;
  return Math.round(pricePerMinute * MINUTES_PER_HOUR);
};

export const hourToMinutePrice = (pricePerHour?: number | null): number => {
  if (pricePerHour == null || !Number.isFinite(pricePerHour)) return 0;
  const raw = pricePerHour / MINUTES_PER_HOUR;
  return Math.round(raw * PER_MINUTE_SCALE) / PER_MINUTE_SCALE;
};
