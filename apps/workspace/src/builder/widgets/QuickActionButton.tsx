import type { LucideIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";

// A single quick-action tile, one per module (see the "Quick Actions"
// catalog domain) — placed and resized independently rather than bundled
// into one shared action bar, so a role's dashboard only carries the
// actions relevant to it. `bare` chrome (see card-variants.ts) so this is
// just the button, no outer card border doubling up on its own.
export default function QuickActionButton({
  label,
  icon: Icon,
  accent = "#57534e",
  route,
}: {
  label: string;
  icon?: LucideIcon;
  accent?: string;
  /** Real admin-host route this action opens — each Quick Actions catalog item sets its own. */
  route?: string;
}) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => {
        if (route) navigate(route);
        else console.log(`Quick action: ${label}`);
      }}
      className="flex h-full w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-border bg-muted px-3 text-left hover:bg-accent hover:text-accent-foreground"
    >
      {Icon ? (
        <span
          className="flex size-6 shrink-0 items-center justify-center rounded-md"
          style={{ backgroundColor: `${accent}29`, color: accent }}
          aria-hidden
        >
          <Icon className="size-3.5" />
        </span>
      ) : null}
      <span className="truncate text-[12px] font-medium text-foreground">{label}</span>
    </button>
  );
}
