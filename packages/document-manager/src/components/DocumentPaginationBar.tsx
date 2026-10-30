import { Pagination } from "@repo/ui";

export type DocumentPaginationBarProps = {
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (nextPageNumber: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  pageSizeOptions?: number[];
  isLoading?: boolean;
};

export function DocumentPaginationBar({
  pageNumber,
  pageSize,
  totalPages,
  totalCount,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [8, 12, 24, 48],
  isLoading,
}: DocumentPaginationBarProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const from = totalCount === 0 ? 0 : (pageNumber - 1) * pageSize + 1;
  const to = Math.min(pageNumber * pageSize, totalCount);

  return (
    <div className="flex flex-col gap-3 border-t border-stone-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-xs text-stone-500">
        Showing <span className="font-medium text-stone-800">{from}–{to}</span> of{" "}
        <span className="font-medium text-stone-800">{totalCount}</span> documents
      </div>
      <Pagination
        page={pageNumber}
        totalPages={safeTotalPages}
        onPageChange={onPageChange}
        pageSize={pageSize}
        onPageSizeChange={onPageSizeChange}
        pageSizeOptions={pageSizeOptions}
        disabled={isLoading}
      />
    </div>
  );
}
