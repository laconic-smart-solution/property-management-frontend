import { ChevronDown, ChevronUp } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { TableSkeletonRows } from "@repo/ui";
import { PaginationBar } from "@property-management/components/PaginationBar";
import { cn } from "@property-management/lib/cn";
import type { Column, SortDir } from "@property-management/components/DataTable";

export type { Column } from "@property-management/components/DataTable";

function shouldIgnoreRowClickTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    Boolean(
      target.closest(
        "a, button, input, select, textarea, [role='button'], [role='menuitem']",
      ),
    )
  );
}

type ServerPagedTableProps<T> = {
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  /** 1-based page index from API */
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (nextPageNumber: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  pageSizeOptions?: number[];
  isLoading?: boolean;
  empty?: ReactNode;
  /** Whole-row navigation (skips when click originated on links, buttons, or menus). */
  onRowClick?: (row: T) => void;
  getRowAriaLabel?: (row: T) => string;
};

export function ServerPagedTable<T>({
  columns,
  rows,
  getRowKey,
  pageNumber,
  pageSize,
  totalPages,
  totalCount,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
  isLoading,
  empty,
  onRowClick,
  getRowAriaLabel,
}: ServerPagedTableProps<T>) {
  const [sort, setSort] = useState<{ id: string; dir: SortDir } | null>(null);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.id === sort.id);
    if (!col?.sortable || !col.sortValue) return rows;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const va = col.sortValue!(a);
      const vb = col.sortValue!(b);
      if (typeof va === "number" && typeof vb === "number") {
        return (va - vb) * dir;
      }
      return (
        String(va).localeCompare(String(vb), undefined, {
          sensitivity: "base",
          numeric: true,
        }) * dir
      );
    });
  }, [columns, rows, sort]);

  function toggleSort(id: string) {
    const col = columns.find((c) => c.id === id);
    if (!col?.sortable) return;
    setSort((prev) => {
      if (!prev || prev.id !== id) return { id, dir: "asc" };
      if (prev.dir === "asc") return { id, dir: "desc" };
      return null;
    });
  }

  if (!isLoading && rows.length === 0) {
    return <>{empty ?? null}</>;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50/80">
            <tr>
              {columns.map((c) => {
                const active = sort?.id === c.id;
                return (
                  <th
                    key={c.id}
                    scope="col"
                    className={cn(
                      "px-4 py-3 font-semibold text-stone-700",
                      c.sortable && "cursor-pointer select-none hover:bg-stone-100/80",
                      c.className,
                    )}
                    onClick={() => (c.sortable ? toggleSort(c.id) : undefined)}
                  >
                    <span className="inline-flex items-center gap-1">
                      {c.header}
                      {c.sortable ? (
                        <span className="text-stone-400">
                          {active && sort?.dir === "asc" ? (
                            <ChevronUp className="size-4" />
                          ) : active && sort?.dir === "desc" ? (
                            <ChevronDown className="size-4" />
                          ) : (
                            <ChevronDown className="size-4 opacity-40" />
                          )}
                        </span>
                      ) : null}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody
            className={cn(isLoading && sorted.length > 0 && "opacity-60")}
            aria-busy={isLoading || undefined}
          >
            {isLoading && sorted.length === 0 ? (
              <TableSkeletonRows
                columnCount={columns.length}
                rowCount={Math.min(Math.max(pageSize, 5), 10)}
              />
            ) : (
              sorted.map((row) => (
                <tr
                  key={getRowKey(row)}
                  aria-label={
                    onRowClick ? (getRowAriaLabel?.(row) ?? undefined) : undefined
                  }
                  className={cn(
                    "border-b border-stone-100 transition-colors hover:bg-stone-100",
                    onRowClick && "cursor-pointer",
                  )}
                  onClick={
                    onRowClick
                      ? (e) => {
                          if (shouldIgnoreRowClickTarget(e.target)) return;
                          onRowClick(row);
                        }
                      : undefined
                  }
                >
                  {columns.map((c) => (
                    <td key={c.id} className={cn("px-4 py-3 text-stone-800", c.className)}>
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PaginationBar
        pageNumber={pageNumber}
        pageSize={pageSize}
        totalPages={totalPages}
        totalCount={totalCount}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        pageSizeOptions={pageSizeOptions}
        isLoading={isLoading}
      />
    </div>
  );
}
