import type { ServiceContractDto } from "../types";

type ServiceContractDtoRaw = ServiceContractDto &
  Record<string, unknown> & {
    agreed_payment_amount_thb?: unknown;
  };

/** Maps API contract payloads (camelCase or snake_case) to {@link ServiceContractDto}. */
export function normalizeServiceContractDto(raw: ServiceContractDtoRaw): ServiceContractDto {
  const agreedRaw =
    raw.agreedPaymentAmountThb ?? raw.agreed_payment_amount_thb;
  let agreedPaymentAmountThb: number | null | undefined;
  if (agreedRaw == null || agreedRaw === "") {
    agreedPaymentAmountThb = undefined;
  } else {
    const n = typeof agreedRaw === "number" ? agreedRaw : Number(agreedRaw);
    agreedPaymentAmountThb = Number.isFinite(n) ? n : undefined;
  }
  return {
    ...raw,
    agreedPaymentAmountThb,
  };
}
