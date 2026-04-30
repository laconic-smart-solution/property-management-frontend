/** Central React Query keys for `/api/tnnt/v1`. */

export const tnntKeys = {
  all: ["tnnt"] as const,

  customers: {
    all: () => [...tnntKeys.all, "customers"] as const,
    page: (scope: string) => [...tnntKeys.customers.all(), "page", scope] as const,
    detail: (id: number) => [...tnntKeys.customers.all(), "detail", id] as const,
  },

  occupancies: {
    all: () => [...tnntKeys.all, "occupancies"] as const,
    byCustomer: (customerId: number) =>
      [...tnntKeys.occupancies.all(), "customer", customerId] as const,
  },

  contracts: {
    all: () => [...tnntKeys.all, "contracts"] as const,
    detail: (id: number) => [...tnntKeys.contracts.all(), "detail", id] as const,
    page: (scope: string) => [...tnntKeys.contracts.all(), "page", scope] as const,
  },

  lilyUsers: {
    all: () => [...tnntKeys.all, "lily-users"] as const,
    detail: (id: number) => [...tnntKeys.lilyUsers.all(), "detail", id] as const,
    page: (scope: string) => [...tnntKeys.lilyUsers.all(), "page", scope] as const,
  },

  lilyRoles: {
    all: () => [...tnntKeys.all, "lily-roles"] as const,
    list: () => [...tnntKeys.lilyRoles.all(), "list"] as const,
  },
};
