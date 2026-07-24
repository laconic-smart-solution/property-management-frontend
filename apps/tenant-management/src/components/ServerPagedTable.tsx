import { ChevronDown, ChevronRight, ChevronUp } from "lucide-react";
import { Fragment, useMemo, useState, type ReactNode } from "react";
import { Button, TableSkeletonRows } from "@repo/ui";
import { PaginationBar } from "@tenant-management/components/PaginationBar";
import { cn } from "@tenant-management/lib/cn";
import type { Column, SortDir } from "@tenant-management/components/DataTable";

export type { Column } from "@tenant-management/components/DataTable";

type ServerPagedTableProps<T> = {
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (nextPageNumber: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  pageSizeOptions?: number[];
  isLoading?: boolean;
  empty?: ReactNode;
  /** When set, the row is clickable for navigation/detail (omit for header-only clicks). */
  onRowClick?: (row: T) => void;
  getRowAriaLabel?: (row: T) => string;
  /** Expanded row keys (controlled). When set with {@link renderExpandedRow}, shows reveal UI. */
  expandedRowKeys?: ReadonlySet<string>;
  onToggleExpand?: (rowKey: string) => void;
  renderExpandedRow?: (row: T) => ReactNode;
  getExpandAriaLabel?: (row: T, expanded: boolean) => string;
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
  expandedRowKeys,
  onToggleExpand,
  renderExpandedRow,
  getExpandAriaLabel,
}: ServerPagedTableProps<T>) {
  const [sort, setSort] = useState<{ id: string; dir: SortDir } | null>(null);
  const expandable = Boolean(renderExpandedRow && onToggleExpand);
  const colSpan = columns.length + (expandable ? 1 : 0);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.id === sort.id);
    if (!col?.sortable || !col.sortValue) return rows;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const va = col.sortValue!(a);
      const vb = col.sortValue!(b);
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
      return String(va).localeCompare(String(vb), undefined, { sensitivity: "base", numeric: true }) * dir;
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

  if (!isLoading && rows.length === 0) return <>{empty ?? null}</>;

  return (
    <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50/80">
            <tr>
              {expandable ? (
                <th scope="col" className="w-10 px-2 py-3">
                  <span className="sr-only">Expand</span>
                </th>
              ) : null}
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
                columnCount={colSpan}
                rowCount={Math.min(Math.max(pageSize, 5), 10)}
              />
            ) : (
              sorted.map((row) => {
                const key = getRowKey(row);
                const expanded = expandedRowKeys?.has(key) ?? false;
                return (
                  <Fragment key={key}>
                    <tr
                      aria-label={
                        onRowClick
                          ? (getRowAriaLabel?.(row) ?? undefined)
                          : undefined
                      }
                      className={cn(
                        "border-b border-stone-100 transition-colors hover:bg-stone-100",
                        onRowClick && "cursor-pointer",
                        expanded && "bg-stone-50/80",
                      )}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                    >
                      {expandable ? (
                        <td className="px-2 py-3 align-middle">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-expanded={expanded}
                            aria-label={
                              getExpandAriaLabel?.(row, expanded) ??
                              (expanded ? "Hide details" : "Show details")
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleExpand?.(key);
                            }}
                          >
                            {expanded ? (
                              <ChevronDown className="size-4" aria-hidden />
                            ) : (
                              <ChevronRight className="size-4" aria-hidden />
                            )}
                          </Button>
                        </td>
                      ) : null}
                      {columns.map((c) => (
                        <td
                          key={c.id}
                          className={cn("px-4 py-3 text-stone-800", c.className)}
                        >
                          {c.cell(row)}
                        </td>
                      ))}
                    </tr>
                    {expandable && expanded ? (
                      <tr className="border-b border-stone-100 bg-stone-50/60">
                        <td colSpan={colSpan} className="px-4 py-4">
                          {renderExpandedRow?.(row)}
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })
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
