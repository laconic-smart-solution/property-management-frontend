import type { ServiceContractDto } from "../types";

type ServiceContractDtoRaw = ServiceContractDto &
  Record<string, unknown> & {
    agreed_payment_amount_thb?: unknown;
    security_deposit_thb?: unknown;
  };

/** Maps API contract payloads (camelCase or snake_case) to {@link ServiceContractDto}. */
export function normalizeServiceContractDto(raw: ServiceContractDtoRaw): ServiceContractDto {
  const agreedRaw =
    raw.agreedPaymentAmountThb ?? raw.agreed_payment_amount_thb;
  const termRaw = raw.contractTermMonths ?? raw.contract_term_months;
  let agreedPaymentAmountThb: number | null | undefined;
  if (agreedRaw == null || agreedRaw === "") {
    agreedPaymentAmountThb = undefined;
  } else {
    const n = typeof agreedRaw === "number" ? agreedRaw : Number(agreedRaw);
    agreedPaymentAmountThb = Number.isFinite(n) ? n : undefined;
  }
  let contractTermMonths: number | null | undefined;
  if (termRaw == null || termRaw === "") {
    contractTermMonths = undefined;
  } else {
    const n = typeof termRaw === "number" ? termRaw : Number(termRaw);
    contractTermMonths = Number.isFinite(n) ? n : undefined;
  }
  const securityRaw = raw.securityDepositThb ?? raw.security_deposit_thb;
  let securityDepositThb: number | null | undefined;
  if (securityRaw == null || securityRaw === "") {
    securityDepositThb = undefined;
  } else {
    const n = typeof securityRaw === "number" ? securityRaw : Number(securityRaw);
    securityDepositThb = Number.isFinite(n) ? n : undefined;
  }
  return {
    ...raw,
    agreedPaymentAmountThb,
    contractTermMonths,
    securityDepositThb,
  };
}
