/** Allowed preset contract terms (months). */
export const SERVICE_CONTRACT_TERM_MONTHS = [1, 2, 3, 6, 12] as const;

export type ServiceContractTermMonths = (typeof SERVICE_CONTRACT_TERM_MONTHS)[number];

export const SERVICE_CONTRACT_TERM_OPTIONS: ReadonlyArray<{
  value: ServiceContractTermMonths;
  label: string;
}> = [
  { value: 1, label: "1 month" },
  { value: 2, label: "2 months" },
  { value: 3, label: "3 months" },
  { value: 6, label: "6 months" },
  { value: 12, label: "12 months / 1 year" },
];

export function serviceContractTermLabel(months: number | null | undefined): string {
  const match = SERVICE_CONTRACT_TERM_OPTIONS.find((o) => o.value === months);
  return match?.label ?? (months != null ? `${months} months` : "—");
}

type IsoDateParts = { y: number; m: number; d: number };

function parseIsoDate(value: string): IsoDateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return { y, m, d };
}

function formatIsoDate(parts: IsoDateParts): string {
  return `${parts.y}-${String(parts.m).padStart(2, "0")}-${String(parts.d).padStart(2, "0")}`;
}

/** Mirrors Java {@code start.plusMonths(months).minusDays(1)} for inclusive contract end dates. */
function plusMonths(parts: IsoDateParts, months: number): IsoDateParts {
  const totalMonths = parts.y * 12 + (parts.m - 1) + months;
  const y = Math.floor(totalMonths / 12);
  const m = (totalMonths % 12) + 1;
  const daysInMonth = new Date(y, m, 0).getDate();
  const d = Math.min(parts.d, daysInMonth);
  return { y, m, d };
}

function minusDays(parts: IsoDateParts, days: number): IsoDateParts {
  const dt = new Date(parts.y, parts.m - 1, parts.d);
  dt.setDate(dt.getDate() - days);
  return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate() };
}

export function calculateContractEndDate(
  startDate: string,
  termMonths: number,
): string {
  const start = parseIsoDate(startDate);
  if (!start || termMonths < 1) return "";
  return formatIsoDate(minusDays(plusMonths(start, termMonths), 1));
}

export function inferServiceContractTermMonths(
  startDate: string | null | undefined,
  endDate: string | null | undefined,
): ServiceContractTermMonths | undefined {
  if (!startDate?.trim() || !endDate?.trim()) return undefined;
  for (const months of SERVICE_CONTRACT_TERM_MONTHS) {
    if (calculateContractEndDate(startDate, months) === endDate.trim()) {
      return months;
    }
  }
  return undefined;
}

export function isServiceContractTermMonths(
  value: unknown,
): value is ServiceContractTermMonths {
  return (
    typeof value === "number" &&
    (SERVICE_CONTRACT_TERM_MONTHS as readonly number[]).includes(value)
  );
}
