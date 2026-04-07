import { useParams } from "react-router-dom";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { MOCK_EXPLORE_UNITS } from "@customer-app/shared/mock";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";

const amenities = [
  "Wi-Fi",
  "Whiteboard",
  "TV / Screen",
  "Power outlets",
  "Air conditioning",
  "Printer access",
] as const;

export function SpaceDetailPage() {
  const { unitId } = useParams();
  const unit = MOCK_EXPLORE_UNITS.find((u) => u.id === unitId) ?? MOCK_EXPLORE_UNITS[0];

  return (
    <div className="space-y-6">
      <SpacePhotoPlaceholder className="h-48 w-full rounded-2xl" />
      <div className="-mx-1 flex gap-2 overflow-x-auto">
        {[1, 2, 3, 4].map((i) => (
          <SpacePhotoPlaceholder key={i} className="h-16 w-20 shrink-0 rounded-lg" label={`${i}`} />
        ))}
      </div>
      <div>
        <h1 className="text-xl font-bold text-foreground">{unit.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {unit.projectName} · Building A · {unit.floorLabel}
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-lg font-semibold">👥 {unit.capacity}</p>
            <p className="text-[10px] text-muted-foreground">Capacity</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-lg font-semibold">📐 {unit.areaSqm}</p>
            <p className="text-[10px] text-muted-foreground">sqm</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-xs font-semibold leading-tight">{unit.type}</p>
            <p className="text-[10px] text-muted-foreground">Type</p>
          </div>
        </div>
      </div>
      <section>
        <h2 className="mb-2 text-sm font-semibold">Amenities</h2>
        <div className="grid grid-cols-2 gap-2">
          {amenities.map((a) => (
            <div key={a} className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
              {a}
            </div>
          ))}
        </div>
      </section>
      <SpacePhotoPlaceholder className="h-32 w-full rounded-xl" label="Floor plan preview" />
      <section>
        <h2 className="mb-2 text-sm font-semibold">Availability</h2>
        <p className="text-xs text-muted-foreground">
          Select a slot below (dummy). Green = available, gold = selected.
        </p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {["9a", "10a", "11a", "1p", "2p", "3p", "4p", "5p"].map((s, i) => (
            <button
              key={s}
              type="button"
              className={
                i === 2
                  ? "rounded-lg bg-primary py-2 text-xs font-medium text-primary-foreground"
                  : "rounded-lg bg-teal-50 py-2 text-xs font-medium text-teal-900 ring-1 ring-teal-200"
              }
            >
              {s}
            </button>
          ))}
        </div>
      </section>
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Book this space</h2>
        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Date</dt>
            <dd>Tue, 8 Apr 2026</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Time</dt>
            <dd>9:00 AM — 12:00 PM</dd>
          </div>
          <div className="flex justify-between border-t border-border pt-2 font-semibold">
            <dt>Total</dt>
            <dd>฿ {(unit.hourlyThb * 3).toLocaleString()}</dd>
          </div>
        </dl>
        <Button asChild className="mt-4 w-full">
          <Link to="/bookings/bk-1/confirmation">Confirm booking</Link>
        </Button>
      </div>
    </div>
  );
}
