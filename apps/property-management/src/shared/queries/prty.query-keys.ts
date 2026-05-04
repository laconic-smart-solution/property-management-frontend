/** Central React Query keys for `/api/prty/v1` (invalidate consistently from mutations). */

export const prtyKeys = {
  all: ["prty"] as const,

  projects: {
    all: () => [...prtyKeys.all, "projects"] as const,
    list: () => [...prtyKeys.projects.all(), "list"] as const,
    page: (scope: string) => [...prtyKeys.projects.all(), "page", scope] as const,
    detail: (id: number) => [...prtyKeys.projects.all(), "detail", id] as const,
  },

  buildings: {
    all: () => [...prtyKeys.all, "buildings"] as const,
    list: () => [...prtyKeys.buildings.all(), "list"] as const,
    page: (scope: string) => [...prtyKeys.buildings.all(), "page", scope] as const,
    detail: (id: number) => [...prtyKeys.buildings.all(), "detail", id] as const,
  },

  floors: {
    all: () => [...prtyKeys.all, "floors"] as const,
    list: () => [...prtyKeys.floors.all(), "list"] as const,
    page: (scope: string) => [...prtyKeys.floors.all(), "page", scope] as const,
    detail: (id: number) => [...prtyKeys.floors.all(), "detail", id] as const,
  },

  units: {
    all: () => [...prtyKeys.all, "units"] as const,
    list: () => [...prtyKeys.units.all(), "list"] as const,
    page: (scope: string) => [...prtyKeys.units.all(), "page", scope] as const,
    detail: (id: number) => [...prtyKeys.units.all(), "detail", id] as const,
    importFilesPage: (scope: string) =>
      [...prtyKeys.units.all(), "import-files", "page", scope] as const,
    importErrors: (id: number) =>
      [...prtyKeys.units.all(), "import-files", "errors", id] as const,
  },

  unitImages: {
    all: () => [...prtyKeys.all, "unit-images"] as const,
    page: (scope: string) => [...prtyKeys.unitImages.all(), "page", scope] as const,
    detail: (id: number) => [...prtyKeys.unitImages.all(), "detail", id] as const,
    byUnit: (unitId: number) => [...prtyKeys.unitImages.all(), "unit", unitId] as const,
  },

  facilities: {
    all: () => [...prtyKeys.all, "facilities"] as const,
    list: () => [...prtyKeys.facilities.all(), "list"] as const,
    detail: (id: number) => [...prtyKeys.facilities.all(), "detail", id] as const,
  },

  countries: {
    all: () => [...prtyKeys.all, "countries"] as const,
    list: () => [...prtyKeys.countries.all(), "list"] as const,
    detail: (id: number) => [...prtyKeys.countries.all(), "detail", id] as const,
  },

  cities: {
    all: () => [...prtyKeys.all, "cities"] as const,
    list: () => [...prtyKeys.cities.all(), "list"] as const,
    detail: (id: number) => [...prtyKeys.cities.all(), "detail", id] as const,
  },

  unitTypes: {
    all: () => [...prtyKeys.all, "unitTypes"] as const,
    list: () => [...prtyKeys.unitTypes.all(), "list"] as const,
    detail: (id: number) => [...prtyKeys.unitTypes.all(), "detail", id] as const,
    page: (scope: string) => [...prtyKeys.unitTypes.all(), "page", scope] as const,
    infinite: (search: string) =>
      [...prtyKeys.unitTypes.all(), "infinite", search] as const,
  },

  documentTypes: {
    all: () => [...prtyKeys.all, "documentTypes"] as const,
    list: () => [...prtyKeys.documentTypes.all(), "list"] as const,
    detail: (id: number) =>
      [...prtyKeys.documentTypes.all(), "detail", id] as const,
    page: (scope: string) =>
      [...prtyKeys.documentTypes.all(), "page", scope] as const,
    infinite: (search: string) =>
      [...prtyKeys.documentTypes.all(), "infinite", search] as const,
  },

  info: () => [...prtyKeys.all, "info"] as const,
};
