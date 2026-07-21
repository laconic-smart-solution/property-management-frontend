import { cn } from "@repo/ui";
import { Link } from "react-router-dom";

export type ShellBreadcrumb = { label: string; to?: string };

/** Matches admin-host `PageHeader` breadcrumb + title layout. */
export function PageHeader({
  breadcrumbs,
  title,
  description,
  actions,
}: {
  breadcrumbs?: ShellBreadcrumb[];
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-2">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <nav aria-label="Breadcrumb" className="text-sm text-stone-500">
            <ol className="flex flex-wrap items-center gap-1.5">
              {breadcrumbs.map((b, i) => (
                <li key={`${b.label}-${i}`} className="flex items-center gap-1.5">
                  {i > 0 ? <span className="text-stone-300">/</span> : null}
                  {b.to ? (
                    <Link
                      to={b.to}
                      className={cn(
                        "font-medium text-stone-500 hover:text-stone-800",
                        i === breadcrumbs.length - 1 && "text-stone-800",
                      )}
                    >
                      {b.label}
                    </Link>
                  ) : (
                    <span
                      className={cn(
                        "font-medium",
                        i === breadcrumbs.length - 1 ? "text-stone-800" : "text-stone-500",
                      )}
                    >
                      {b.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        ) : null}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">{title}</h1>
          {description ? <p className="mt-1 text-sm text-stone-500">{description}</p> : null}
        </div>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
