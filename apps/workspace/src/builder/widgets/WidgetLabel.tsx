import type { ReactNode } from "react";

export function WidgetLabel({ children }: { children: ReactNode }) {
  return <div className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{children}</div>;
}
