import type { RentalContractDto } from "../types";

type RentalContractDtoRaw = RentalContractDto &
  Record<string, unknown> & {
    agreed_payment_amount_thb?: unknown;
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
    holdingDepositAgreementId,
  };
}
