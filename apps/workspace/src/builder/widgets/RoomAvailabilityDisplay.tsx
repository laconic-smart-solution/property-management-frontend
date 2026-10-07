import { RoomAvailabilityDisplay } from "@repo/analytics-reporting";
import type { CardVariantKey } from "../catalog/card-variants";
import { WidgetLabel } from "./WidgetLabel";

export default function RoomAvailabilityDisplayWidget({
  label,
}: {
  label: string;
  variant?: CardVariantKey;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-visible">
      <WidgetLabel>{label}</WidgetLabel>
      <div className="min-h-0 flex-1 overflow-visible">
        <RoomAvailabilityDisplay />
      </div>
    </div>
  );
}
