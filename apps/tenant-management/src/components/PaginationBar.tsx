import { Pagination } from "@repo/ui";

type PaginationBarProps = {
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (nextPageNumber: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  pageSizeOptions?: number[];
  isLoading?: boolean;
};

export function PaginationBar({
  pageNumber,
  pageSize,
  totalPages,
  totalCount,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
  isLoading,
}: PaginationBarProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const from = totalCount === 0 ? 0 : (pageNumber - 1) * pageSize + 1;
  const to = Math.min(pageNumber * pageSize, totalCount);

  return (
    <div className="flex flex-col gap-3 border-t border-stone-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-xs text-stone-500">
        Showing <span className="font-medium text-stone-800">{from}–{to}</span> of{" "}
        <span className="font-medium text-stone-800">{totalCount}</span> results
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
