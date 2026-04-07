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
};
