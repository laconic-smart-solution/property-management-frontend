/** Lily permission codes for Holding Deposit Agreements (`seed/permissions.json`). */
export const HDA_PERMISSIONS = {
  list: "holding-deposit-agreement.agreement.list",
  read: "holding-deposit-agreement.agreement.read",
  create: "holding-deposit-agreement.agreement.create",
  update: "holding-deposit-agreement.agreement.update",
  submit: "holding-deposit-agreement.agreement.submit",
  extensionCreate: "holding-deposit-agreement.agreement.extension.create",
  manage: "holding-deposit-agreement.agreement.manage",
  viewModule: "holding-deposit-agreement.view.module",
} as const;

/** Pre-split codes still granted on some roles until migrated in Lily. */
export const HDA_PERMISSIONS_LEGACY = {
  list: "contract-agreement.holding-deposit.list",
  read: "contract-agreement.holding-deposit.read",
  create: "contract-agreement.holding-deposit.create",
  update: "contract-agreement.holding-deposit.update",
  submit: "contract-agreement.holding-deposit.submit",
  extensionCreate: "contract-agreement.holding-deposit.extension.create",
  manage: "contract-agreement.holding-deposit.manage",
} as const;

export type HoldingDepositPermissionAction = keyof typeof HDA_PERMISSIONS;

const LEGACY_BY_ACTION: Record<
  Exclude<HoldingDepositPermissionAction, "viewModule">,
  string
> = {
  list: HDA_PERMISSIONS_LEGACY.list,
  read: HDA_PERMISSIONS_LEGACY.read,
  create: HDA_PERMISSIONS_LEGACY.create,
  update: HDA_PERMISSIONS_LEGACY.update,
  submit: HDA_PERMISSIONS_LEGACY.submit,
  extensionCreate: HDA_PERMISSIONS_LEGACY.extensionCreate,
  manage: HDA_PERMISSIONS_LEGACY.manage,
};

/** Effective codes to check for an action (current + legacy + manage umbrella). */
export function holdingDepositPermissionCodesFor(
  action: Exclude<HoldingDepositPermissionAction, "viewModule">,
): readonly string[] {
  return [
    HDA_PERMISSIONS[action],
    HDA_PERMISSIONS.manage,
    LEGACY_BY_ACTION[action],
    HDA_PERMISSIONS_LEGACY.manage,
  ];
}
