import type { QuickActionsData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

export default function QuickActionsBar({ label, data }: { label: string; data: QuickActionsData }) {
  const actions = data.actions ?? [];

  return (
    <div className="flex h-full flex-col justify-center">
      <WidgetLabel>{label}</WidgetLabel>
      <div className="grid auto-cols-fr grid-flow-col gap-2.5">
        {actions.map((action) => (
          // Mock stage — no real navigation/mutation wired up yet.
          <button
            key={action.label}
            type="button"
            className="cursor-pointer rounded-lg border border-border bg-muted px-3 py-2 text-[12px] font-medium text-foreground hover:bg-accent hover:text-accent-foreground"
            onClick={() => console.log(`Quick action: ${action.label}`)}
          >
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
}
