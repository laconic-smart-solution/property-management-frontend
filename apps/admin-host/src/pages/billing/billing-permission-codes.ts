export const BILLING_PERM = {
  viewList: "billing.invoice.list",
  editPaid: "billing.invoice.edit-paid",
  updateReceipt: "billing.receipt.update",
  signApprovedBy: "billing.invoice.sign-approved-by",
  /** Module "Super": issue without company stamp / e-sign (opt-in, not implied by Admin). */
  forceIssueInvoice: "billing.invoice.force-issue",
  forceIssueReceipt: "billing.receipt.force-issue",
} as const;
