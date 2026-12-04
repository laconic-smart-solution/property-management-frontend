import { cn } from "@repo/ui";

/** Small numeric pill used on nav items (unread messages, unpaid invoices, …). Renders nothing for 0. */
export function CountBadge({
  count,
  className,
  tone = "destructive",
}: {
  count: number;
  className?: string;
  tone?: "destructive" | "brass";
}) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        "inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none tabular-nums",
        tone === "destructive"
          ? "bg-destructive text-white"
          : "bg-brass text-brass-foreground",
        className,
      )}
      aria-label={`${count} pending`}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}
