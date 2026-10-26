import type { RentalContractDto } from "../types";

type RentalContractDtoRaw = RentalContractDto &
  Record<string, unknown> & {
    agreed_payment_amount_thb?: unknown;
    security_deposit_thb?: unknown;
    contract_term_months?: unknown;
    holding_deposit_agreement_id?: unknown;
  };

/** Maps API rental contract payloads (camelCase or snake_case) to {@link RentalContractDto}. */
export function normalizeRentalContractDto(raw: RentalContractDtoRaw): RentalContractDto {
  const agreedRaw =
    raw.agreedPaymentAmountThb ?? raw.agreed_payment_amount_thb;
  let agreedPaymentAmountThb: number | null | undefined;
  if (agreedRaw == null || agreedRaw === "") {
    agreedPaymentAmountThb = undefined;
  } else {
    const n = typeof agreedRaw === "number" ? agreedRaw : Number(agreedRaw);
    agreedPaymentAmountThb = Number.isFinite(n) ? n : undefined;
  }

  const securityRaw = raw.securityDepositThb ?? raw.security_deposit_thb;
  let securityDepositThb: number | null | undefined;
  if (securityRaw == null || securityRaw === "") {
    securityDepositThb = undefined;
  } else {
    const n = typeof securityRaw === "number" ? securityRaw : Number(securityRaw);
    securityDepositThb = Number.isFinite(n) ? n : undefined;
  }

  const termRaw = raw.contractTermMonths ?? raw.contract_term_months;
  let contractTermMonths: number | null | undefined;
  if (termRaw == null || termRaw === "") {
    contractTermMonths = undefined;
  } else {
    const n = typeof termRaw === "number" ? termRaw : Number(termRaw);
    contractTermMonths = Number.isFinite(n) ? n : undefined;
  }

  const hdaRaw =
    raw.holdingDepositAgreementId ?? raw.holding_deposit_agreement_id;
  let holdingDepositAgreementId: number | null | undefined;
  if (hdaRaw == null || hdaRaw === "") {
    holdingDepositAgreementId = undefined;
  } else {
    const n = typeof hdaRaw === "number" ? hdaRaw : Number(hdaRaw);
    holdingDepositAgreementId = Number.isFinite(n) ? n : undefined;
  }

  return {
    ...raw,
    agreedPaymentAmountThb,
    securityDepositThb,
    contractTermMonths,
    holdingDepositAgreementId,
    customerSigned: Boolean(raw.customerSigned ?? raw.customer_signed),
    repaymentSchedule: (raw.repaymentSchedule ?? raw.repayment_schedule ?? []) as RentalContractDto["repaymentSchedule"],
  };
}
