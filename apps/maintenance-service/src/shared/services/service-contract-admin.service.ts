import { maintenanceClient } from "../api/maintenance-client";

type ApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
};

export type ServiceContractMaintenanceFeeRow = {
  id?: number;
  feeTypeId?: number;
  feeTypeName?: string;
  customerFeePercentage?: number;
};

export type ServiceContractRow = {
  id?: number;
  organizationId?: number;
  customerUserId?: number;
  entityType?: string;
  entityId?: number;
  maintenanceRequestFees?: ServiceContractMaintenanceFeeRow[];
};

/** Page service contracts linked to the selected property entity (tenant from org header). */
export async function fetchServiceContractsForEntity(
  entityType: string,
  entityId: number,
): Promise<ServiceContractRow[]> {
  const res = await maintenanceClient.post<ApiEnvelope<ServiceContractRow[]>>(
    "/service-contracts/pageable",
    {
      pageNumber: 1,
      pageSize: 200,
      sortBy: "updatedAt",
      sortOrder: "DESC",
      filter: {
        entityType: entityType.trim().toUpperCase(),
        entityId,
      },
    },
  );
  const rows = res.data.data;
  return Array.isArray(rows) ? rows : [];
}

export async function fetchServiceContractById(id: number): Promise<ServiceContractRow> {
  const res = await maintenanceClient.get<ApiEnvelope<ServiceContractRow>>(
    `/service-contracts/${id}`,
  );
  return res.data.data ?? {};
}
