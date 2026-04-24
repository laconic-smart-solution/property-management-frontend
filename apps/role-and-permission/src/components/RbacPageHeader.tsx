import { Link } from "react-router-dom";
import { cn } from "@repo/ui";

type Crumb = { label: string; to?: string };

export function RbacPageHeader({
  breadcrumbs,
  title,
  description,
}: {
  breadcrumbs?: Crumb[];
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      {breadcrumbs && breadcrumbs.length > 0 ? (
        <nav aria-label="Breadcrumb" className="text-sm text-stone-500">
          <ol className="flex flex-wrap items-center gap-1.5">
            {breadcrumbs.map((b, i) => (
              <li
                key={`${b.label}-${i}`}
                className="flex items-center gap-1.5"
              >
                {i > 0 ? <span className="text-stone-300">/</span> : null}
                {b.to ? (
                  <Link
                    to={b.to}
                    className="font-medium text-amber-800 hover:underline"
                  >
                    {b.label}
                  </Link>
                ) : (
                  <span
                    className={cn(
                      "font-medium",
                      i === breadcrumbs.length - 1
                        ? "text-stone-800"
                        : "text-stone-500",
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
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 text-sm text-stone-500">{description}</p>
        ) : null}
      </div>
    </div>
  );
}
