import type { FrmFormPageRequest, ServiceContractPageRequest } from "../types";

export const contractQueryKeys = {
  root: ["contract"] as const,
  frmForms: () => [...contractQueryKeys.root, "frm-forms"] as const,
  /** Stable key parts for paginated FRM form list (admin). */
  frmFormsPage: (body: FrmFormPageRequest) =>
    [
      ...contractQueryKeys.root,
      "frm-forms-page",
      body.pageNumber ?? 1,
      body.pageSize ?? 20,
      body.sortBy ?? "",
      body.sortOrder ?? "",
      body.filter?.organizationId ?? "",
      body.filter?.name ?? "",
    ] as const,
  frmForm: (id: number | null | undefined) =>
    [...contractQueryKeys.root, "frm-form", id] as const,
  /** Stable key parts for paginated service contract list. */
  serviceContractsPage: (body: ServiceContractPageRequest) =>
    [
      ...contractQueryKeys.root,
      "service-contracts-page",
      body.pageNumber ?? 1,
      body.pageSize ?? 10,
      body.sortBy ?? "",
      body.sortOrder ?? "",
      body.filter?.organizationId ?? "",
      body.filter?.entityType ?? "",
      body.filter?.entityId ?? "",
      body.filter?.customerUserId ?? "",
    ] as const,
  serviceContract: (id: number | null | undefined) =>
    [...contractQueryKeys.root, "service-contract", id] as const,
};
