const MINUTES_PER_HOUR = 60;

const roundTo2 = (value: number): number => Math.round(value * 100) / 100;

export const minuteToHourPrice = (pricePerMinute?: number | null): number => {
  if (pricePerMinute == null || !Number.isFinite(pricePerMinute)) return 0;
  return roundTo2(pricePerMinute * MINUTES_PER_HOUR);
};

export const hourToMinutePrice = (pricePerHour?: number | null): number => {
  if (pricePerHour == null || !Number.isFinite(pricePerHour)) return 0;
  return roundTo2(pricePerHour / MINUTES_PER_HOUR);
};
