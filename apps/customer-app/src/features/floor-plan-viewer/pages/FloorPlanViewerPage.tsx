import { useCallback, useEffect, useMemo } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button, Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui";
import { ExploreViewSwitcher } from "@customer-app/features/explore/components/ExploreViewSwitcher";
import { FloorPlanViewer } from "../components/FloorPlanViewer";
import { facilitiesForProject } from "../lib/prty-floor-plan-loader";
import { clusterBlocksByUnit, clusterUnitId } from "../lib/group-units";
import { usePrtyFloorCatalog } from "../hooks/use-prty-floor-catalog";
import type { BookingRequest } from "../types";
import { useSubmitCustomerBooking } from "@customer-app/shared/queries/customer-booking.query";


export function FloorPlanViewerPage() {  const { floorId } = useParams();
  const navigate = useNavigate();
  const { floors, facilities, loading, error, reload } = usePrtyFloorCatalog();
  const submitBooking = useSubmitCustomerBooking();

  useEffect(() => {
    if (!floorId || floors.length === 0) return;
    if (!floors.some((f) => f.id === floorId)) {
      navigate(appHref("explore/floors"), { replace: true });
    }
  }, [floorId, floors, navigate, appHref]);

  const floor = useMemo(() => floors.find((f) => f.id === floorId), [floors, floorId]);

  const siteFacilities = useMemo(
    () => facilitiesForProject(facilities, floor?.projectId),
    [facilities, floor?.projectId],
  );

  const unitsInActiveFloor = useMemo(() => {
    if (!floor) return [];
    const availabilityByUnit = new Map(
      floor.availability.map((a) => [a.unit_id, a]),
    );
    const clusters = clusterBlocksByUnit(floor.layout);
    const rows: Array<{
      key: string;
      unitId: string;
      code: string;
      name: string;
      typeLabel: string;
      capacity: number;
      areaSqm: number;
      statusLabel: string;
      statusClass: string;
      prtyUnitId?: number;
    }> = [];

    for (const [key, blocks] of clusters) {
      const unitId = clusterUnitId(blocks);
      if (!unitId) continue;
      const unitData = blocks[0]?.unit_data;
      if (!unitData) continue;
      const availability = availabilityByUnit.get(unitId);
      const areaSqm = Math.round(
        blocks.reduce((sum, block) => sum + block.width_m * block.length_m, 0),
      );
      const status = availability?.status ?? "limited";
      const statusLabel =
        status === "available"
          ? "Available"
          : status === "limited"
            ? "Limited"
            : status === "booked"
              ? "Booked"
              : "Maintenance";
      const statusClass =
        status === "available"
          ? "bg-teal-50 text-teal-900"
          : status === "limited"
            ? "bg-orange-50 text-orange-900"
            : "bg-stone-100 text-stone-700";

      // "Explore bookings list view" should only surface reservable spaces.
      if (status !== "available" && status !== "limited") {
        continue;
      }

      rows.push({
        key,
        unitId,
        code: unitData.code,
        name: unitData.name,
        typeLabel:
          unitData.unitTypeName ??
          unitData.type?.replaceAll("_", " ") ??
          "Space",
        capacity: unitData.capacity,
        areaSqm,
        statusLabel,
        statusClass,
        prtyUnitId: availability?.prty_unit_id,
      });
    }

    return rows.sort((a, b) => a.code.localeCompare(b.code));
  }, [floor]);

  const onBookUnit = useCallback(
    async (b: BookingRequest) => {
      try {
        const result = await submitBooking.mutateAsync({
          unitId: b.unit_id,
          date: b.date,
          slots: b.slots,
          totalPrice: b.total_price,
          needApproval: b.need_approval,
          currencyCode: "THB",
        });
        navigate(appHref(`bookings/${result.id}/confirmation`), {
          state: { booking: result },
        });
      } catch {
        /* Error toast: CustomerQueryProvider default mutation onError */
      }
    },
    [navigate, appHref, submitBooking],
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="outline" size="sm">
          <Link to={appHref("explore/floors")}>Back to floors</Link>
        </Button>
        <ExploreViewSwitcher active="floor-plan" />
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-base font-semibold text-foreground">{floor.floorTitle}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Project: {floor.projectName ?? "-"} · Building: {floor.buildingName ?? "-"}
        </p>
      </div>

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

      <Tabs defaultValue="floor-plan" className="w-full">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="floor-plan">Floor plan view</TabsTrigger>
          <TabsTrigger value="explore-list">Explore bookings list view</TabsTrigger>
        </TabsList>

        <TabsContent value="floor-plan" className="mt-4">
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
        </TabsContent>

        <TabsContent value="explore-list" className="mt-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {unitsInActiveFloor.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground sm:col-span-2 xl:col-span-3">
                No units found on this floor.
              </div>
            ) : (
              unitsInActiveFloor.map((unit) => (
                <article
                  key={unit.key}
                  className="flex h-full min-h-[150px] flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">
                      {unit.name} <span className="text-muted-foreground">({unit.code})</span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {unit.typeLabel} · 👥 {unit.capacity} · 📐 {unit.areaSqm} sqm
                    </p>
                    <span
                      className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${unit.statusClass}`}
                    >
                      {unit.statusLabel}
                    </span>
                  </div>
                  <div className="mt-auto">
                    {unit.prtyUnitId != null ? (
                      <Button asChild size="sm" className="w-full sm:w-auto">
                        <Link
                          to={appHref(`explore/${String(unit.prtyUnitId)}`)}
                        >
                          Open booking
                        </Link>
                      </Button>
                    ) : (
                      <Button size="sm" variant="secondary" className="w-full sm:w-auto" disabled>
                        Open booking
                      </Button>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
