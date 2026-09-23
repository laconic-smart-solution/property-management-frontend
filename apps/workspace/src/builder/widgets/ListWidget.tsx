import type { ListData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

export default function ListWidget({ label, data }: { label: string; data: ListData }) {
  const items = data.items ?? [];

  return (
    <div className="flex h-full flex-col">
      <WidgetLabel>{label}</WidgetLabel>
      <ul className="flex flex-col gap-2">
        {items.map((item, i) => (
          <li key={i}>
            <div className="text-xs font-semibold">{item.title}</div>
            <div className="text-[11px] text-muted-foreground">{item.subtitle}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
