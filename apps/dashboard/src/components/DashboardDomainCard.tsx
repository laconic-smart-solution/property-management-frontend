import type { LucideIcon } from "lucide-react";
import {
  statusRoleCssVar,
  statusRoleForLabel,
} from "@dashboard/shared/lib/dashboard-status-color";
import type { DashboardCard } from "@dashboard/shared/types/dashboard-api.types";

/** Structural, not the Operations-specific `DashboardSectionMeta` — this card
 * is shared across every dashboard tab, each with its own section meta shape. */
type DomainSectionMeta = { label: string; accentVar: string; icon: LucideIcon };

/** One summary tile per domain: headline total plus status breakdown, flush in the bento. */
export function DashboardDomainCard({
  section,
  cards,
}: {
  section: DomainSectionMeta;
  cards: DashboardCard[];
}) {
  const primary =
    cards.find((card) => card.permission.code.endsWith("_total")) ?? cards[0];
  const secondary = cards.filter((card) => card !== primary);
  const Icon = section.icon;

  return (
    <div className="flex h-full min-h-0 flex-col p-5">
      <div className="flex items-center gap-2">
        <span
          className="flex size-6 shrink-0 items-center justify-center rounded-md"
          style={{
            backgroundColor: `color-mix(in srgb, var(${section.accentVar}) 16%, white)`,
            color: `var(${section.accentVar})`,
          }}
          aria-hidden
        >
          <Icon className="size-3.5" />
        </span>
        <p className="truncate text-xs font-medium text-stone-500">{section.label}</p>
      </div>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">
        {primary.count.toLocaleString()}
      </p>
      <p className="text-[11px] text-stone-400">{primary.permission.name}</p>

      {secondary.length > 0 ? (
        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1.5 border-t border-stone-100 pt-3">
          {secondary.map((card) => {
            const role = statusRoleForLabel(card.permission.name);
            return (
              <div key={card.permission.code} className="min-w-0">
                <p className="flex items-center gap-1.5 text-[11px] text-stone-400">
                  <span
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: statusRoleCssVar(role) }}
                    aria-hidden
                  />
                  {card.permission.name}
                </p>
                <p className="text-sm font-semibold text-stone-800">
                  {card.count.toLocaleString()}
                </p>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
