export const commKeys = {
  announcements: {
    all: () => ["comm", "announcements"] as const,
    page: (body: string) => ["comm", "announcements", "page", body] as const,
    detail: (id: number) => ["comm", "announcements", "detail", id] as const,
  },
};
