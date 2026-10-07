import { useId } from "react";
import { cn } from "@customer-app/lib/cn";

export function SpacePhotoPlaceholder({
  className,
  label,
  title,
}: {
  className?: string;
  /** @deprecated Prefer `title` — shown as the generated cover caption. */
  label?: string;
  title?: string;
}) {
  const gid = `ph-${useId().replace(/:/g, "")}`;
  const caption = (title ?? label ?? "").trim();

  return (
    <div
      className={cn("relative overflow-hidden bg-primary/10 text-primary", className)}
      role="img"
      aria-label={caption ? `${caption} placeholder image` : "Space placeholder image"}
    >
      <svg
        viewBox="0 0 240 90"
        className="absolute inset-0 size-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
      >
        <defs>
          <linearGradient id={`${gid}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.22" />
            <stop offset="55%" stopColor="var(--primary)" stopOpacity="0.12" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.08" />
          </linearGradient>
        </defs>
        <rect width="240" height="90" fill={`url(#${gid}-bg)`} />
        <circle cx="214" cy="10" r="46" fill="var(--primary)" opacity="0.18" />
        <circle cx="188" cy="72" r="28" fill="var(--primary)" opacity="0.12" />
        <circle cx="22" cy="86" r="38" fill="var(--primary)" opacity="0.14" />
      </svg>
    </div>
  );
}
