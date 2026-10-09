import type { LucideIcon } from "lucide-react";
import type { WorkspaceCard } from "@workspace/shared/types/workspace-api.types";

/** Structural, not the Operations-specific `WorkspaceSectionMeta` — this card
 * is shared across every dashboard tab, each with its own section meta shape. */
type DomainSectionMeta = { label: string; accentVar: string; icon: LucideIcon };

/** One summary tile per domain: icon, headline total, and the total's name. */
export function WorkspaceDomainCard({
  section,
  cards,
}: {
  section: DomainSectionMeta;
  cards: WorkspaceCard[];
}) {
  const primary =
    cards.find((card) => card.permission.code.endsWith("_total")) ?? cards[0];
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
    </div>
  );
}
