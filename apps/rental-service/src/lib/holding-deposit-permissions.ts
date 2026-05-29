/** Read access for holding deposit APIs when prefilling rental contracts. */
export const RENTAL_HDA_READ_PERMISSION_CODES = [
  "holding-deposit-agreement.agreement.read",
  "holding-deposit-agreement.agreement.manage",
  "contract-agreement.holding-deposit.read",
  "contract-agreement.holding-deposit.manage",
] as const;
