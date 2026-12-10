export const customerKeys = {
  all: ["customer-app"] as const,

  bookings: {
    all: () => [...customerKeys.all, "bookings"] as const,
    list: (params?: { bookingReference?: string; authKey?: string }) =>
      [...customerKeys.bookings.all(), "list", params ?? {}] as const,
    detail: (id: string) => [...customerKeys.bookings.all(), "detail", id] as const,
  },

  explore: {
    all: () => [...customerKeys.all, "explore"] as const,
    list: () => [...customerKeys.explore.all(), "list"] as const,
    detail: (unitId: string) => [...customerKeys.explore.all(), "detail", unitId] as const,
    unitImageStoredKeys: (unitId: string) =>
      [...customerKeys.explore.all(), "unit-image-stored-keys", unitId] as const,
    floorsPage: (params: {
      pageSize: number;
      search: string;
      buildingId?: number;
      status?: string;
    }) => [...customerKeys.explore.all(), "floors-page", params] as const,
    buildingsBrief: () => [...customerKeys.explore.all(), "buildings-brief"] as const,
    prtyProjectsAll: () => [...customerKeys.explore.all(), "prty-projects"] as const,
    prtyCitiesAll: () => [...customerKeys.explore.all(), "prty-cities"] as const,
    prtyBuildingsAll: () => [...customerKeys.explore.all(), "prty-buildings"] as const,
    prtyFloorsAll: () => [...customerKeys.explore.all(), "prty-floors"] as const,
    catalogBundle: () => [...customerKeys.explore.all(), "catalog-bundle"] as const,
    landingPreview: (limit: number, mode: string = "book") =>
      [...customerKeys.explore.all(), "landing-preview", limit, mode] as const,
    unitsInfinite: (params: Record<string, unknown>) =>
      [...customerKeys.explore.all(), "units-infinite", params] as const,
    unitThumbKeys: (idsKey: string) =>
      [...customerKeys.explore.all(), "unit-thumb-keys", idsKey] as const,
    floorLayout: (floorId: number) =>
      [...customerKeys.explore.all(), "floor-layout", floorId] as const,
  },

  floorCatalog: {
    all: () => [...customerKeys.all, "floor-catalog"] as const,
  },

  announcements: {
    all: () => [...customerKeys.all, "announcements"] as const,
    list: () => [...customerKeys.announcements.all(), "list"] as const,
  },

  notifications: {
    all: () => [...customerKeys.all, "notifications"] as const,
    recent: (recipientAuthServerUserId: string) =>
      [...customerKeys.notifications.all(), "recent", recipientAuthServerUserId] as const,
    unread: (recipientAuthServerUserId: string) =>
      [...customerKeys.notifications.all(), "unread", recipientAuthServerUserId] as const,
  },

  supportChats: {
    all: () => [...customerKeys.all, "support-chats"] as const,
    customerRoom: (userId: string, userName: string, organizationId?: number) =>
      [
        ...customerKeys.supportChats.all(),
        "customer-room",
        userId,
        userName,
        organizationId ?? null,
      ] as const,
    mine: (userId: string) => [...customerKeys.supportChats.all(), "mine", userId] as const,
    messagesPage: (roomId: string, body: string) =>
      [...customerKeys.supportChats.all(), "messages", roomId, body] as const,
  },

  invoices: {
    all: () => [...customerKeys.all, "invoices"] as const,
    byBooking: (bookingId: number) =>
      [...customerKeys.invoices.all(), "booking", bookingId] as const,
    byMaintenanceTicket: (ticketId: number) =>
      [...customerKeys.invoices.all(), "maintenance-ticket", ticketId] as const,
    minePage: (cursor: string) => [...customerKeys.invoices.all(), "mine-page", cursor] as const,
    mineDetail: (invoiceId: number) => [...customerKeys.invoices.all(), "mine-detail", invoiceId] as const,
    enrichment: (entityType: string, entityId: number) =>
      [...customerKeys.invoices.all(), "enrichment", entityType, entityId] as const,
  },

  assistant: {
    all: () => [...customerKeys.all, "assistant"] as const,
    ask: () => [...customerKeys.assistant.all(), "ask"] as const,
  },

  leases: {
    all: () => [...customerKeys.all, "leases"] as const,
    list: (params: { pageNumber: number; pageSize: number; customerUserId?: number }) =>
      [...customerKeys.leases.all(), "list", params] as const,
    detail: (contractId: number) => [...customerKeys.leases.all(), "detail", contractId] as const,
  },

  rentalContracts: {
    all: () => [...customerKeys.all, "rental-contracts"] as const,
    list: (params: { pageNumber: number; pageSize: number; customerUserId?: number }) =>
      [...customerKeys.rentalContracts.all(), "list", params] as const,
    detail: (contractId: number) =>
      [...customerKeys.rentalContracts.all(), "detail", contractId] as const,
  },

  svo: {
    all: () => [...customerKeys.all, "svo"] as const,
    serviceOffer: (id: number) => [...customerKeys.svo.all(), "service-offer", id] as const,
  },

  holdingDeposits: {
    all: () => [...customerKeys.all, "holding-deposits"] as const,
    page: (cursor: string) => [...customerKeys.holdingDeposits.all(), "page", cursor] as const,
    detail: (id: number) => [...customerKeys.holdingDeposits.all(), "detail", id] as const,
  },

  lilyUser: {
    all: () => [...customerKeys.all, "lily-user"] as const,
    byAuthServerId: (authServerUserId: string) =>
      [...customerKeys.lilyUser.all(), "by-auth", authServerUserId] as const,
  },

  account: {
    all: () => [...customerKeys.all, "account"] as const,
    profile: () => [...customerKeys.account.all(), "profile"] as const,
  },

  serviceRequests: {
    all: () => [...customerKeys.all, "service-requests"] as const,
    mine: (source?: { sourceType: string; sourceId: number }) =>
      [...customerKeys.serviceRequests.all(), "mine", source ?? {}] as const,
  },

};
