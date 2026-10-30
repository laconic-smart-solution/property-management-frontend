import * as React from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../lib/utils";

export interface PaginationProps {
  /** Current active page (1-based) */
  page: number;
  /** Total number of pages */
  totalPages: number;
  /** Callback when page is changed */
  onPageChange: (page: number) => void;
  /** Current page size (optional) */
  pageSize?: number;
  /** Callback when page size changes (optional) */
  onPageSizeChange?: (size: number) => void;
  /** Page size dropdown options */
  pageSizeOptions?: number[];
  /** Whether to show the page size dropdown (defaults to true if onPageSizeChange is provided) */
  showPageSize?: boolean;
  /** Whether to show the "Go to [ ] Page" quick jumper (defaults to true) */
  showQuickJumper?: boolean;
  /** Style variant for the active page button: "circle" (default) or "rounded" */
  variant?: "circle" | "rounded";
  /** Optional disabled state */
  disabled?: boolean;
  /** Optional container class name */
  className?: string;
}

function computePageItems(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  if (current <= 4) {
    return [1, 2, 3, 4, 5, "...", total];
  }

  if (current >= total - 3) {
    return [1, "...", total - 4, total - 3, total - 2, total - 1, total];
  }

  return [1, "...", current - 1, current, current + 1, "...", total];
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  pageSize = 10,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
  showPageSize = Boolean(onPageSizeChange),
  showQuickJumper = true,
  variant = "circle",
  disabled = false,
  className,
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const items = React.useMemo(
    () => computePageItems(safePage, safeTotalPages),
    [safePage, safeTotalPages],
  );

  const [jumpValue, setJumpValue] = React.useState("");

  const handleJumpSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseInt(jumpValue.trim(), 10);
    if (!isNaN(parsed)) {
      const clamped = Math.min(Math.max(1, parsed), safeTotalPages);
      if (clamped !== safePage) {
        onPageChange(clamped);
      }
    }
    setJumpValue("");
  };

  const isCircle = variant === "circle";
  const shapeCls = isCircle ? "rounded-full" : "rounded-md";

  return (
    <nav
      role="navigation"
      aria-label="Pagination Navigation"
      className={cn(
        "flex flex-wrap items-center gap-2.5 text-xs text-stone-600 select-none",
        disabled && "pointer-events-none opacity-50",
        className,
      )}
    >
      {/* Previous button */}
      <button
        type="button"
        aria-label="Previous Page"
        disabled={safePage <= 1 || disabled}
        onClick={() => onPageChange(safePage - 1)}
        className={cn(
          "flex size-8 items-center justify-center border border-transparent transition-colors",
          shapeCls,
          "hover:bg-stone-100 hover:text-stone-900 active:bg-stone-200",
          "disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent",
        )}
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
      </button>

      {/* Number buttons & ellipses */}
      {items.map((item, idx) => {
        if (item === "...") {
          return (
            <span
              key={`ellipsis-${idx}`}
              className="flex size-8 items-center justify-center text-stone-400 font-medium tracking-widest"
              aria-hidden="true"
            >
              •••
            </span>
          );
        }

        const isActive = item === safePage;
        return (
          <button
            key={`page-${item}`}
            type="button"
            aria-label={`Page ${item}`}
            aria-current={isActive ? "page" : undefined}
            onClick={() => onPageChange(item)}
            className={cn(
              "flex h-8 min-w-[2rem] items-center justify-center px-2 text-xs transition-all",
              shapeCls,
              isActive
                ? "border border-indigo-400 bg-indigo-50/80 font-semibold text-indigo-600 shadow-xs"
                : "text-stone-600 hover:bg-stone-100 hover:text-stone-900 active:bg-stone-200",
            )}
          >
            {item}
          </button>
        );
      })}

      {/* Next button */}
      <button
        type="button"
        aria-label="Next Page"
        disabled={safePage >= safeTotalPages || disabled}
        onClick={() => onPageChange(safePage + 1)}
        className={cn(
          "flex size-8 items-center justify-center border border-transparent transition-colors",
          shapeCls,
          "hover:bg-stone-100 hover:text-stone-900 active:bg-stone-200",
          "disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent",
        )}
      >
        <ChevronRight className="size-4" aria-hidden="true" />
      </button>

      {/* Page size dropdown */}
      {showPageSize && onPageSizeChange && (
        <div className="relative inline-flex items-center ml-1">
          <select
            value={pageSize}
            disabled={disabled}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            aria-label="Items per page"
            className={cn(
              "h-8 appearance-none border border-stone-200 bg-white pl-3 pr-7 text-xs text-stone-700 shadow-2xs transition-colors cursor-pointer",
              shapeCls,
              "hover:border-indigo-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500",
            )}
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt} / page
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2 size-3.5 text-stone-400"
            aria-hidden="true"
          />
        </div>
      )}

      {/* Quick jumper: Go to [ ] Page */}
      {showQuickJumper && safeTotalPages > 1 && (
        <form
          onSubmit={handleJumpSubmit}
          className="flex items-center gap-1.5 ml-2 text-xs text-stone-500"
        >
          <span>Go to</span>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={jumpValue}
            placeholder=""
            disabled={disabled}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "");
              setJumpValue(val);
            }}
            onBlur={() => handleJumpSubmit()}
            aria-label="Jump to page"
            className={cn(
              "h-8 w-12 border border-stone-200 bg-white text-center text-xs text-stone-800 shadow-2xs transition-colors",
              shapeCls,
              "hover:border-indigo-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500",
            )}
          />
          <span>Page</span>
        </form>
      )}
    </nav>
  );
}
