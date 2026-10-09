import type { AlertData, AlertSeverity } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

const SEVERITY_DOT: Record<AlertSeverity, string> = {
  info: "bg-muted-foreground",
  warn: "bg-status-warning",
  bad: "bg-status-critical",
};

export default function AlertFeed({ label, data }: { label: string; data: AlertData }) {
  const items = data.items ?? [];

  return (
    <div className="flex h-full flex-col">
      <WidgetLabel>{label}</WidgetLabel>
      <ul className="flex flex-col gap-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className={`mt-1 size-2 shrink-0 rounded-full ${SEVERITY_DOT[item.severity] ?? SEVERITY_DOT.info}`} />
            <div>
              <div className="text-xs">{item.message}</div>
              <div className="text-[10px] text-muted-foreground">{item.time}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
