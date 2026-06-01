export type LilySvoApiResponse<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data: T | null;
  meta?: LilySvoPageMeta | null;
};

export type LilySvoPageMeta = {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};
