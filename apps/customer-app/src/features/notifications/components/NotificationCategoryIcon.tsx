import { Bell, CalendarDays, Megaphone, Receipt, Wrench } from "lucide-react";
import { cn } from "@repo/ui";
import type { NotificationCategory } from "../lib/notification-category";

const META: Record<
  NotificationCategory,
  { icon: typeof Bell; className: string }
> = {
  booking: { icon: CalendarDays, className: "bg-primary/10 text-primary" },
  payment: { icon: Receipt, className: "bg-brass-soft text-brass-ink" },
  maintenance: { icon: Wrench, className: "bg-warning-soft text-warning" },
  announcement: { icon: Megaphone, className: "bg-accent text-accent-foreground" },
  general: { icon: Bell, className: "bg-muted text-muted-foreground" },
};

export function NotificationCategoryIcon({
  category,
  className,
}: {
  category: NotificationCategory;
  className?: string;
}) {
  const { icon: Icon, className: tone } = META[category];
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-xl",
        tone,
        className,
      )}
      aria-hidden
    >
      <Icon className="size-4" />
    </span>
  );
}
