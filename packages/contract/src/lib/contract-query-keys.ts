export const contractQueryKeys = {
  root: ["contract"] as const,
  frmForms: () => [...contractQueryKeys.root, "frm-forms"] as const,
  frmForm: (id: number | null | undefined) =>
    [...contractQueryKeys.root, "frm-form", id] as const,
  serviceContracts: () => [...contractQueryKeys.root, "service-contracts"] as const,
  serviceContract: (id: number | null | undefined) =>
    [...contractQueryKeys.root, "service-contract", id] as const,
};
