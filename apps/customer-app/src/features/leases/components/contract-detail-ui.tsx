import type { ComponentType, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Eye } from "lucide-react";
import { Button, cn } from "@repo/ui";
import { spacesHubHref } from "@customer-app/features/spaces/lib/spaces-hub";

/** Shared building blocks so lease and rental contract detail pages look identical. */

export function ContractBackLink() {
  return (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className="-ml-2 mb-4 h-9 gap-1.5 px-2 text-muted-foreground hover:text-foreground"
    >
      <Link to={spacesHubHref("contracts")}>
        <ArrowLeft className="size-4" />
        My Spaces
      </Link>
    </Button>
  );
}

export function ContractDetailHeader({
  eyebrow,
  title,
  subtitle,
  statusLabel,
  statusClassName,
  actions,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  subtitle?: ReactNode;
  statusLabel?: string | null;
  statusClassName?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <div
        className="pointer-events-none absolute inset-0 bg-linear-to-br from-primary/[0.06] via-transparent to-transparent"
        aria-hidden
      />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-3">
          <p className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <span>{eyebrow}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-muted/80 px-2 py-0.5 font-normal normal-case tracking-normal text-muted-foreground ring-1 ring-border">
              <Eye className="size-3" aria-hidden />
              View only
            </span>
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h1>
          {subtitle ? (
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {subtitle}
            </p>
          ) : null}
          {children}
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
          {statusLabel ? (
            <span
              className={cn(
                "self-start rounded-full px-3 py-1 text-xs font-semibold sm:self-end",
                statusClassName,
              )}
            >
              {statusLabel}
            </span>
          ) : null}
          {actions}
        </div>
      </div>
    </header>
  );
}

export function SectionTitle({
  icon: Icon,
  children,
  description,
}: {
  icon: ComponentType<{ className?: string }>;
  children: ReactNode;
  description?: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
        <Icon className="size-4 shrink-0 text-primary" aria-hidden />
        {children}
      </h2>
      {description ? (
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}

export function ContractSection({
  icon,
  title,
  description,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
      <SectionTitle icon={icon} description={description}>
        {title}
      </SectionTitle>
      {children}
    </section>
  );
}

export function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
      <span className="min-w-[8.5rem] text-xs font-medium text-muted-foreground">
        {label}
      </span>
      <div className="min-w-0 flex-1 text-sm text-foreground">{value}</div>
    </div>
  );
}
