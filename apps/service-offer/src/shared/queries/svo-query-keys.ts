export const svoQueryKeys = {
  all: ["svo", "service-offer"] as const,
  list: () => [...svoQueryKeys.all, "list"] as const,
  detail: (id: string) => [...svoQueryKeys.all, "detail", id] as const,
};
