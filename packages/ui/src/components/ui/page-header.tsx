import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

/** @deprecated Breadcrumbs are no longer rendered. */
export type PageHeaderBreadcrumb = { label: string; to?: string };

export type PageHeaderProps = {
  /** @deprecated Ignored — breadcrumbs are no longer rendered. */
  breadcrumbs?: PageHeaderBreadcrumb[];
  /**
   * @deprecated Ignored — the All modules control was removed.
   * Kept optional so existing call sites keep type-checking.
   */
  allModulesTo?: string | false;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

export function PageHeader({
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            {title}
          </h1>
          {description ? (
            <div className="text-sm text-stone-500">{description}</div>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
