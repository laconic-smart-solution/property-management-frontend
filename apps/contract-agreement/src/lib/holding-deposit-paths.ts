/** Admin-host route prefix for the Holding Deposit Agreements module. */
export const HOLDING_DEPOSIT_AGREEMENTS_BASE = "/holding-deposit-agreements";

export function holdingDepositListPath(): string {
  return HOLDING_DEPOSIT_AGREEMENTS_BASE;
}

export function holdingDepositNewPath(): string {
  return `${HOLDING_DEPOSIT_AGREEMENTS_BASE}/new`;
}

export function holdingDepositDetailPath(agreementId: number | string): string {
  return `${HOLDING_DEPOSIT_AGREEMENTS_BASE}/${agreementId}`;
}

export function holdingDepositEditPath(agreementId: number | string): string {
  return `${HOLDING_DEPOSIT_AGREEMENTS_BASE}/${agreementId}/edit`;
}
