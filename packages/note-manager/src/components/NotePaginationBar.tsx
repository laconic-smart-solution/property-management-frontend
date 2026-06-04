import { Button } from "@repo/ui";

export type NotePaginationBarProps = {
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (nextPageNumber: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  pageSizeOptions?: number[];
  isLoading?: boolean;
};

export function NotePaginationBar({
  pageNumber,
  pageSize,
  totalPages,
  totalCount,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [6, 12, 24, 48],
  isLoading,
}: NotePaginationBarProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const from = totalCount === 0 ? 0 : (pageNumber - 1) * pageSize + 1;
  const to = Math.min(pageNumber * pageSize, totalCount);

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <label htmlFor="note-page-size">Per page</label>
        <select
          id="note-page-size"
          className="rounded-md border border-border bg-background px-2 py-1 text-sm shadow-sm"
          value={pageSize}
          disabled={!onPageSizeChange || isLoading}
          onChange={(e) => onPageSizeChange?.(Number(e.target.value))}
        >
          {pageSizeOptions.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <span aria-live="polite">
          {from}-{to} of {totalCount}
        </span>
        <span>
          Page {pageNumber} of {safeTotalPages}
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pageNumber <= 1 || isLoading}
            onClick={() => onPageChange(pageNumber - 1)}
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pageNumber >= safeTotalPages || isLoading}
            onClick={() => onPageChange(pageNumber + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
