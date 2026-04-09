import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { showToast } from "@repo/ui";
import { bookingService, extractApiErrorMessage as extractBookingError } from "@repo/booking-reservation";
import { FloorPlanViewer } from "../components/FloorPlanViewer";
import { facilitiesForProject } from "../lib/prty-floor-plan-loader";
import { usePrtyFloorCatalog } from "../hooks/use-prty-floor-catalog";
import type { BookingRequest } from "../types";

export function FloorPlanViewerPage() {
  const navigate = useNavigate();
  const { floors, facilities, loading, error, reload } = usePrtyFloorCatalog();
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (floors.length === 0) {
      setActiveId(null);
      return;
    }
    setActiveId((prev) => {
      if (prev && floors.some((f) => f.id === prev)) return prev;
      return floors[0]!.id;
    });
  }, [floors]);

  const floor = useMemo(
    () => (activeId ? floors.find((f) => f.id === activeId) : undefined) ?? floors[0],
    [floors, activeId],
  );

  const siteFacilities = useMemo(
    () => facilitiesForProject(facilities, floor?.projectId),
    [facilities, floor?.projectId],
  );

  const onBookUnit = useCallback(
    async (b: BookingRequest) => {
      try {
        const result = await bookingService.submitCustomerBooking({
          unitId: b.unit_id,
          date: b.date,
          slots: b.slots,
          totalPrice: b.total_price,
          needApproval: b.need_approval,
          currencyCode: "THB",
        });
        navigate(`/bookings/${result.id}/confirmation`, { state: { booking: result } });
      } catch (e: unknown) {
        showToast.error({
          title: "Could not complete booking",
          description: extractBookingError(e),
        });
      }
    },
    [navigate],
  );

  if (loading && floors.length === 0) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-2/3 animate-pulse rounded-lg bg-muted" />
        <div className="h-[320px] animate-pulse rounded-xl bg-muted md:h-[420px]" />
        <p className="text-sm text-muted-foreground">Loading floor plans…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
        <p className="text-sm text-destructive">{error}</p>
        <button
          type="button"
          className="text-sm font-medium text-primary underline"
          onClick={() => void reload()}
        >
          Retry
        </button>
      </div>
    );
  }

  if (!floor) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No floor plans are available yet. Ask your administrator to publish layouts for buildings in the property
        admin app.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {floors.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {floors.map((t) => {
            const active = t.id === floor.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveId(t.id)}
                className={
                  active
                    ? "shrink-0 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white"
                    : "shrink-0 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted"
                }
              >
                {t.floorTitle}
              </button>
            );
          })}
        </div>
      ) : null}

      {siteFacilities.length > 0 ? (
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold text-foreground">Building facilities</h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {siteFacilities.map((f) => (
              <li key={f.id ?? f.name} className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{f.name}</span>
                {f.type ? <span className="ml-1 text-xs uppercase">· {f.type.replace(/_/g, " ")}</span> : null}
                {f.locationDescription ? (
                  <span className="mt-0.5 block text-xs">{f.locationDescription}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <FloorPlanViewer
        key={floor.id}
        layout={floor.layout}
        availabilityData={floor.availability}
        floorTitle={floor.floorTitle}
        floorSubtitle={floor.floorSubtitle}
        locationLine={floor.floorSubtitle}
        onBookUnit={onBookUnit}
        loading={false}
      />
    </div>
  );
}
