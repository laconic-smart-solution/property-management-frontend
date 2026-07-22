import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { LayoutGrid } from "lucide-react";
import { cn } from "../../lib/utils";
import { Button } from "./button";

/** @deprecated Breadcrumbs are no longer rendered; prefer `allModulesTo`. */
export type PageHeaderBreadcrumb = { label: string; to?: string };

export type PageHeaderProps = {
  /** @deprecated Ignored — breadcrumbs were replaced by the All modules control. */
  breadcrumbs?: PageHeaderBreadcrumb[];
  /**
   * Destination for the All modules back control.
   * Defaults to `/home`. Pass `false` to hide the button.
   * Hidden automatically on `/home` (HomeModuleTabs owns that control).
   */
  allModulesTo?: string | false;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

export function PageHeader({
  allModulesTo = "/home",
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  const { pathname } = useLocation();
  const onHome = pathname === "/home";
  const showAllModules = allModulesTo !== false && !onHome;

  return (
    <div className={cn("space-y-4", className)}>
      {showAllModules ? (
        <div>
          <Button type="button" variant="outline" size="sm" className="gap-2" asChild>
            <Link to={allModulesTo}>
              <LayoutGrid className="size-4" aria-hidden />
              All modules
            </Link>
          </Button>
        </div>
      ) : null}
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
