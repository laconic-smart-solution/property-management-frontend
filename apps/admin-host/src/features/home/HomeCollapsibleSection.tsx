import type { ComponentType, ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import {
  AnimatePresence,
  cn,
  motion,
  useReducedMotion,
} from "@repo/ui";

export interface HomeCollapsibleSectionProps {
  id: string;
  title: string;
  description?: string;
  icon: ComponentType<{ className?: string }>;
  iconClassName?: string;
  badgeClassName?: string;
  count: number;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
  emptyState?: ReactNode;
  className?: string;
}

export function HomeCollapsibleSection({
  id,
  title,
  description,
  icon: Icon,
  iconClassName,
  badgeClassName,
  count,
  isOpen,
  onToggle,
  children,
  emptyState,
  className,
}: HomeCollapsibleSectionProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div className={cn("w-full space-y-3", className)}>
      <button
        type="button"
        id={`section-toggle-${id}`}
        aria-expanded={isOpen}
        aria-controls={`section-content-${id}`}
        onClick={onToggle}
        className={cn(
          "group flex w-full items-center justify-between gap-3 rounded-xl border border-border/80 bg-card/60 px-4 py-3 text-left shadow-sm backdrop-blur-sm transition-all",
          "hover:border-border hover:bg-card hover:shadow",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-105",
              iconClassName,
            )}
          >
            <Icon className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h2 className="truncate text-base font-semibold text-foreground">
                {title}
              </h2>
              <span
                className={cn(
                  "inline-flex items-center rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground",
                  badgeClassName,
                )}
              >
                {count} {count === 1 ? "module" : "modules"}
              </span>
            </div>
            {description ? (
              <p className="truncate text-xs text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center text-muted-foreground transition-colors group-hover:text-foreground">
          <motion.span
            animate={reducedMotion ? undefined : { rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="flex size-7 items-center justify-center rounded-lg transition-colors group-hover:bg-muted"
          >
            <ChevronDown className="size-4.5" />
          </motion.span>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen ? (
          <motion.div
            key={`section-body-${id}`}
            id={`section-content-${id}`}
            role="region"
            aria-labelledby={`section-toggle-${id}`}
            initial={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, height: 0, overflow: "hidden" }
            }
            animate={
              reducedMotion
                ? { opacity: 1 }
                : { opacity: 1, height: "auto", overflow: "visible" }
            }
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, height: 0, overflow: "hidden" }
            }
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          >
            {count === 0 && emptyState ? emptyState : children}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
