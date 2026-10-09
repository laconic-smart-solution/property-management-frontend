import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

const DEFAULT_PAGE_RESET = ["page"] as const;

export type UsePaginationOptions = {
  pageParam?: string;
  pageSizeParam?: string;
  defaultPage?: number;
  defaultPageSize?: number;
  maxPageSize?: number;
};

/**
 * Syncs page and pageSize with URL search params (1-based page index).
 */
export function usePagination(options?: UsePaginationOptions) {
  const pageParam = options?.pageParam ?? "page";
  const pageSizeParam = options?.pageSizeParam ?? "pageSize";
  const defaultPage = options?.defaultPage ?? 1;
  const defaultPageSize = options?.defaultPageSize ?? 10;
  const maxPageSize = options?.maxPageSize ?? 500;

  const [searchParams, setSearchParams] = useSearchParams();

  const page = useMemo(() => {
    const raw = searchParams.get(pageParam);
    const n = raw ? Number.parseInt(raw, 10) : Number.NaN;
    return Number.isFinite(n) && n >= 1 ? n : defaultPage;
  }, [searchParams, pageParam, defaultPage]);

  const pageSize = useMemo(() => {
    const raw = searchParams.get(pageSizeParam);
    const n = raw ? Number.parseInt(raw, 10) : Number.NaN;
    if (!Number.isFinite(n) || n < 1) return defaultPageSize;
    return Math.min(maxPageSize, n);
  }, [searchParams, pageSizeParam, defaultPageSize, maxPageSize]);

  const setPage = useCallback(
    (next: number) => {
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (next <= defaultPage) p.delete(pageParam);
          else p.set(pageParam, String(next));
          return p;
        },
        { replace: true },
      );
    },
    [setSearchParams, pageParam, defaultPage],
  );

  const setPageSize = useCallback(
    (next: number) => {
      const clamped = Math.min(maxPageSize, Math.max(1, next));
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          p.delete(pageParam);
          if (clamped === defaultPageSize) p.delete(pageSizeParam);
          else p.set(pageSizeParam, String(clamped));
          return p;
        },
        { replace: true },
      );
    },
    [
      setSearchParams,
      pageParam,
      pageSizeParam,
      defaultPageSize,
      maxPageSize,
      defaultPage,
    ],
  );

  return {
    page,
    pageSize,
    setPage,
    setPageSize,
    searchParams,
    setSearchParams,
  };
}

export type UseUrlQueryParamOptions = {
  replace?: boolean;
  /** URL param names to remove when this param changes (default: `["page"]`). */
  resetParamsOnChange?: readonly string[];
  /**
   * Keep the current scroll position when the param changes.
   * Needed when a param drives in-page UI (e.g. home module tabs) that scrolls itself.
   */
  preventScrollReset?: boolean;
};

/**
 * One string search param synced to the URL. Optionally resets pagination when the value changes.
 */
export function useUrlQueryParam(
  key: string,
  defaultValue: string = "",
  hookOptions?: UseUrlQueryParamOptions,
) {
  const [searchParams, setSearchParams] = useSearchParams();
  const replace = hookOptions?.replace ?? true;
  const resetParams = hookOptions?.resetParamsOnChange ?? DEFAULT_PAGE_RESET;
  const preventScrollReset = hookOptions?.preventScrollReset ?? false;

  const value = searchParams.get(key) ?? defaultValue;

  const setValue = useCallback(
    (next: string) => {
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          for (const rk of resetParams) {
            p.delete(rk);
          }
          if (!next || next === defaultValue) p.delete(key);
          else p.set(key, next);
          return p;
        },
        { replace, preventScrollReset },
      );
    },
    [
      key,
      defaultValue,
      replace,
      resetParams,
      preventScrollReset,
      setSearchParams,
    ],
  );

  return [value, setValue] as const;
}
