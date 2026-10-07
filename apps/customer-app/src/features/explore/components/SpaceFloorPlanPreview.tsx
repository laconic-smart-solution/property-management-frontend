import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { FloorPlanCanvas } from "@analytics-reporting/features/room-availability-display/FloorPlanCanvas";
import { roomsFromFloorLayout } from "@analytics-reporting/features/room-availability-display/floor-plan-rooms";
import { parseFloorLayout } from "@analytics-reporting/features/room-availability-floor-plan/lib/parse-floor-layout";
import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";

type SpaceFloorPlanPreviewProps = {
  floorId?: number;
  unitId: string;
  floorLabel?: string;
};

export function SpaceFloorPlanPreview({
  floorId,
  unitId,
  floorLabel,
}: SpaceFloorPlanPreviewProps) {
  const numericUnitId = Number(unitId);
  const floorQuery = useQuery({
    queryKey: customerKeys.explore.floorLayout(floorId ?? 0),
    queryFn: () => prtyFloorService.getById(floorId!),
    enabled: floorId != null && Number.isFinite(floorId) && floorId > 0,
  });

  const layout = useMemo(
    () => parseFloorLayout(floorQuery.data?.layout),
    [floorQuery.data?.layout],
  );
  const rooms = useMemo(
    () => (layout ? roomsFromFloorLayout(layout) : []),
    [layout],
  );
  const selectedRoom = useMemo(() => {
    if (!Number.isFinite(numericUnitId) || numericUnitId <= 0) {
      return rooms.find((r) => r.key === unitId) ?? null;
    }
    return (
      rooms.find((r) => r.unitId === numericUnitId) ??
      rooms.find((r) => r.key === String(numericUnitId)) ??
      null
    );
  }, [rooms, numericUnitId, unitId]);

  if (floorId == null) {
    return (
      <p className="px-5 py-8 text-center text-sm text-muted-foreground">
        No floor plan is linked to this space.
      </p>
    );
  }

  if (floorQuery.isPending) {
    return <div className="h-64 animate-pulse rounded-b-2xl bg-muted" />;
  }

  if (floorQuery.isError || !layout) {
    return (
      <p className="px-5 py-8 text-center text-sm text-muted-foreground">
        Floor plan is not available{floorLabel ? ` for ${floorLabel}` : ""}.
      </p>
    );
  }

  return (
    <FloorPlanCanvas
      layout={layout}
      rooms={rooms}
      selectedKey={selectedRoom?.key ?? null}
      onSelect={() => undefined}
      showChrome={false}
      dimUnselected
      className="h-[280px] w-full overflow-hidden rounded-2xl bg-muted/20"
    />
  );
}
