import type { ReactNode } from "react";
import { Skeleton } from "./skeleton";
import { cn } from "../../lib/utils";

const CELL_WIDTHS = [
  "w-16",
  "w-36",
  "w-20",
  "w-24",
  "w-20",
  "w-16",
  "w-16",
  "w-28",
  "w-12",
] as const;

export type TableSkeletonRowsProps = {
  columnCount: number;
  /** Number of placeholder rows. Defaults to 8. */
  rowCount?: number;
  /** Extra classes on each `<td>` (padding, alignment). */
  tdClassName?: string;
  /**
   * Optional per-column cell content. Return `null`/`undefined` to use the
   * default single-line skeleton for that column.
   */
  renderCell?: (columnIndex: number, rowIndex: number) => ReactNode;
};

/**
 * Skeleton `<tr>` placeholders for data tables while rows are loading.
 * Render inside a `<tbody>`; pair with a real `<thead>` so column headers stay visible.
 */
export function TableSkeletonRows({
  columnCount,
  rowCount = 8,
  tdClassName,
  renderCell,
}: TableSkeletonRowsProps) {
  const safeColumns = Math.max(1, columnCount);
  const safeRows = Math.max(1, rowCount);

  return (
    <>
      {Array.from({ length: safeRows }, (_, row) => (
        <tr
          key={row}
          aria-hidden
          className="border-b border-stone-100 last:border-0"
        >
          {Array.from({ length: safeColumns }, (_, col) => {
            const custom = renderCell?.(col, row);
            return (
              <td key={col} className={cn("px-4 py-3", tdClassName)}>
                {custom ?? (
                  <Skeleton
                    className={cn("h-4 max-w-full", CELL_WIDTHS[col % CELL_WIDTHS.length])}
                  />
                )}
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}
