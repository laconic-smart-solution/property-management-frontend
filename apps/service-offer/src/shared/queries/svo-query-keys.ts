import type { LilySvoListPageableBody } from "@service-offer/shared/api/svo-lily-api";

export const svoQueryKeys = {
  all: ["svo", "service-offer"] as const,
  list: () => [...svoQueryKeys.all, "list"] as const,
  /** Paginated catalog — prefix-match for invalidation. */
  listPage: (body: LilySvoListPageableBody) =>
    [
      ...svoQueryKeys.all,
      "list-page",
      body.pageNumber ?? 1,
      body.pageSize ?? 10,
      body.sortBy ?? "",
      body.sortOrder ?? "",
      body.filter?.serviceName ?? "",
      body.filter?.serviceCode ?? "",
      body.filter?.status ?? "",
    ] as const,
  detail: (id: string) => [...svoQueryKeys.all, "detail", id] as const,
};
