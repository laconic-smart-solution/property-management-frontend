import { useQuery } from "@tanstack/react-query";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { fetchCustomerOrganizationsDirectoryPage } from "@customer-app/shared/services/customer-organization.service";

export function useCustomerOrganizationsDirectory() {
  return useQuery({
    queryKey: customerKeys.organizationDirectory.list(),
    queryFn: () =>
      fetchCustomerOrganizationsDirectoryPage({
        pageNumber: 1,
        pageSize: 500,
        sortBy: "name",
        sortOrder: "ASC",
      }),
    staleTime: 5 * 60 * 1000,
  });
}
