import { useEffect, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  Clock,
  MapPin,
  MessageSquare,
  Ruler,
  Users,
} from "lucide-react";
import type { CustomerBooking } from "@repo/booking-reservation";
import { Button, cn, showToast } from "@repo/ui";
import { useQueryClient } from "@tanstack/react-query";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { customerBookingService } from "@customer-app/shared/services/customer-booking.service";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { UnitImageHeroDialog } from "@customer-app/features/explore/components/UnitImageHeroDialog";
import { SpaceBookStepperPanel } from "@customer-app/features/explore/components/SpaceBookStepperPanel";
import { SpaceFloorPlanPreview } from "@customer-app/features/explore/components/SpaceFloorPlanPreview";
import {
  useExploreSpace,
  useExploreUnitImageStoredKeys,
} from "@customer-app/shared/queries/customer-explore.query";
import { useSubmitCustomerBooking } from "@customer-app/shared/queries/customer-booking.query";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import {
  buildCustomerReturnUrl,
  customerSignInUrl,
} from "@customer-app/shared/lib/auth-actions";
import { UnitHoldingDepositRequestForm } from "@customer-app/features/holding-deposits/components/UnitHoldingDepositRequestForm";
import { exploreListedHourlyThb } from "@customer-app/features/explore/lib/explore-price-rounding";
import { useBreadcrumbCurrentLabel } from "@customer-app/features/shell/components/BreadcrumbLabelContext";

function displayUnitTypeLabel(raw: string | undefined): string {
  const t = (raw ?? "").trim().replace(/_/g, " ");
  if (!t) return "";
  return t.replace(/\bStardard\b/gi, "Standard");
}

export function SpaceDetailPage() {
  const navigate = useNavigate();
  const { unitId } = useParams();
  const session = useAuthSession();
  const qc = useQueryClient();

  const spaceQuery = useExploreSpace(unitId);
  const unitImagesQuery = useExploreUnitImageStoredKeys(unitId);
  const submitBookingMutation = useSubmitCustomerBooking();
  const [submitting, setSubmitting] = useState(false);
  const unit = spaceQuery.data ?? null;
  useBreadcrumbCurrentLabel(unit?.name);
  const unitImageStoredKeys = unitImagesQuery.data ?? [];
  const loading = spaceQuery.isPending || unitImagesQuery.isPending;
  const error =
    (spaceQuery.isError && extractApiErrorMessage(spaceQuery.error)) ||
    (unitImagesQuery.isError &&
      extractApiErrorMessage(unitImagesQuery.error)) ||
    null;

  const [rentRequestOpen, setRentRequestOpen] = useState(false);

  useEffect(() => {
    setRentRequestOpen(false);
  }, [unitId]);

  if (loading) {
    return (
      <div className="space-y-4 px-4 pb-8 sm:px-6 lg:px-8">
        <div className="h-64 w-full max-w-[1200px] animate-pulse rounded-2xl bg-muted" />
        <div className="h-6 w-2/3 max-w-[1200px] animate-pulse rounded bg-muted" />
        <div className="h-4 w-1/2 max-w-[1200px] animate-pulse rounded bg-muted" />
        <div className="grid max-w-[1200px] grid-cols-3 gap-3">
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  if (error || !unit) {
    return (
      <div className="mx-auto flex max-w-sm flex-col items-center gap-4 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
          <MapPin className="size-5 text-muted-foreground" />
        </div>
        <h2 className="text-base font-semibold text-foreground">Space not found</h2>
        <p className="text-sm text-muted-foreground">
          {error ?? "This space may have been removed or the link is invalid."}
        </p>
        <Button asChild variant="outline">
          <Link to={appHref("explore/units")}>Back to Browse spaces</Link>
        </Button>
      </div>
    );
  }

  const space = unit;
  const typeLabel = displayUnitTypeLabel(space.type);
  const placeLine = [
    space.projectName,
    space.buildingName,
    space.floorLabel,
    space.cityName,
  ]
    .filter(Boolean)
    .join(" · ");
  const listedHourlyThb = exploreListedHourlyThb(space.pricePerMinute);
  const slotSelectable = space.availability !== "unavailable";

  function openBookFlow() {
    const returnPath =
      unitId != null && String(unitId).trim() !== ""
        ? appHref(`explore/${unitId}`)
        : appHref("explore/units");
    navigate(customerSignInUrl(buildCustomerReturnUrl(returnPath)));
  }

  async function submitBooking(input: {
    date: string;
    dates: string[];
    slots: string[];
    totalPrice: number;
    dailyPrice: number;
  }): Promise<CustomerBooking[]> {
    if (!unit) {
      throw new Error("Unit not found");
    }
    const dates =
      input.dates && input.dates.length > 0 ? input.dates : [input.date];
    const unitId = space.bookingUnitId || space.id;
    const createdList: CustomerBooking[] = [];

    setSubmitting(true);
    try {
      for (const d of dates) {
        const booking = await customerBookingService.submitBooking({
          unitId,
          date: d,
          slots: input.slots,
          totalPrice: input.dailyPrice,
          needApproval: space.needApproval,
          currencyCode: "THB",
        });
        createdList.push(booking);
      }
      void qc.invalidateQueries({ queryKey: customerKeys.bookings.all() });
      showToast.success({
        title:
          createdList.length === 1
            ? "Booking submitted"
            : `${createdList.length} bookings submitted`,
        description: "Open My bookings to track status and payment.",
      });
      return createdList;
    } catch (error) {
      if (createdList.length > 0) {
        void qc.invalidateQueries({ queryKey: customerKeys.bookings.all() });
        showToast.error({
          title: `${createdList.length} of ${dates.length} bookings submitted`,
          description: extractApiErrorMessage(error),
        });
        return createdList;
      }
      throw error;
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5 px-4 pb-8 sm:px-6 lg:px-8">
      <UnitImageHeroDialog
        imageStoredKeys={unitImageStoredKeys}
        spaceTitle={unit.name}
        variant="gallery"
      />

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1",
              unit.availability === "unavailable"
                ? "bg-destructive/10 text-destructive ring-destructive/20"
                : "bg-emerald-50 text-emerald-900 ring-emerald-200/80",
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                unit.availability === "unavailable"
                  ? "bg-destructive"
                  : "bg-emerald-500",
              )}
            />
            {unit.availability === "unavailable"
              ? "Unavailable"
              : unit.availability === "limited"
                ? "Limited"
                : "Available"}
          </span>
          {typeLabel ? (
            <span className="inline-flex items-center rounded-full bg-brass-soft px-2.5 py-1 text-xs font-medium text-brass-ink">
              {typeLabel}
            </span>
          ) : null}
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {unit.name}
        </h1>
        {placeLine ? (
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" />
            {placeLine}
          </p>
        ) : null}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.9fr)] lg:items-start">
        <div className="min-w-0 space-y-4 self-start">
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Key facts">
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-sm">
              <div className="flex size-9 items-center justify-center rounded-lg bg-indigo-50">
                <Users className="size-4 text-indigo-600" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">{unit.capacity}</p>
                <p className="text-[11px] text-muted-foreground">Capacity</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-sm">
              <div className="flex size-9 items-center justify-center rounded-lg bg-teal-50">
                <Ruler className="size-4 text-teal-600" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">{unit.areaSqm}</p>
                <p className="text-[11px] text-muted-foreground">sqm</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-sm">
              <div className="flex size-9 items-center justify-center rounded-lg bg-brass-soft">
                <Clock className="size-4 text-brass-ink" />
              </div>
              <div>
                <p className="text-lg font-semibold tabular-nums text-foreground">
                  {listedHourlyThb > 0 ? `฿${listedHourlyThb.toLocaleString()}` : "—"}
                </p>
                <p className="text-[11px] text-muted-foreground">per hour</p>
              </div>
            </div>
          </section>

          {unit.rentable && unit.virtualOffice && unit.virtualOfficeMaxSlots != null ? (
            <section className="rounded-2xl border border-sky-200/60 bg-card p-5 shadow-sm dark:border-sky-900/40">
              <h2 className="text-sm font-semibold text-foreground">Virtual office availability</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                This unit supports up to{" "}
                <span className="font-medium text-foreground">{unit.virtualOfficeMaxSlots}</span>{" "}
                concurrent virtual addresses.{" "}
                <span className="font-medium text-foreground">
                  {unit.virtualOfficeAvailableSlots ?? 0}
                </span>{" "}
                {unit.virtualOfficeAvailableSlots === 1 ? "is" : "are"} available now.
              </p>
            </section>
          ) : null}

          <section className="rounded-2xl border border-border bg-card shadow-sm">
            <div className="border-b border-border/60 px-5 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <MapPin className="size-3.5 text-muted-foreground" />
                Location
              </h2>
            </div>
            <dl className="divide-y divide-border/40 px-5">
              {[
                { label: "Project", value: unit.projectName },
                { label: "Building", value: unit.buildingName },
                { label: "Floor", value: unit.floorLabel },
                ...(unit.cityName || unit.countryName
                  ? [
                      {
                        label: "City",
                        value: [unit.cityName, unit.countryName]
                          .filter(Boolean)
                          .join(", "),
                      },
                    ]
                  : []),
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 py-2.5 text-sm"
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right font-medium text-foreground">{value || "—"}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <SpaceFloorPlanPreview
              floorId={unit.floorId}
              unitId={unit.id}
              floorLabel={unit.floorLabel}
            />
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          {unit.bookable ? (
            <>
              <SpaceBookStepperPanel
                unit={unit}
                pending={submitting || submitBookingMutation.isPending}
                signedIn={Boolean(session?.accessToken)}
                slotSelectable={slotSelectable}
                onRequireSignIn={openBookFlow}
                onConfirm={submitBooking}
              />
              <Button asChild variant="outline" className="h-9 w-full">
                <Link
                  to={
                    session?.accessToken
                      ? `${appHref("bookings/new")}?unitId=${encodeURIComponent(space.id)}`
                      : customerSignInUrl(
                          buildCustomerReturnUrl(
                            `${appHref("bookings/new")}?unitId=${encodeURIComponent(space.id)}`,
                          ),
                        )
                  }
                >
                  Book with other spaces
                </Link>
              </Button>
            </>
          ) : null}
          {unit.bookable && unit.rentable ? (
            <Button
              type="button"
              variant="outline"
              className="h-9 w-full"
              onClick={() => setRentRequestOpen(true)}
            >
              Request to rent
            </Button>
          ) : null}

          {unit.rentable && !unit.bookable ? (
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              <div className="space-y-3 px-4 py-4 sm:px-5">
                <h2 className="text-base font-semibold text-foreground">Rent this space</h2>
                <p className="text-xs text-muted-foreground">
                  Place a holding deposit to reserve this unit.
                </p>
                <Button
                  type="button"
                  className="h-11 w-full"
                  onClick={() => setRentRequestOpen(true)}
                >
                  Request to rent
                </Button>
              </div>
            </section>
          ) : null}

          {unit.rentable ? (
            <section className="rounded-2xl border border-border bg-muted/40 p-4 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground">Questions?</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Need help with terms or availability? Message the property team.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-3 w-full gap-2">
                <Link to={appHref("messages")}>
                  <MessageSquare className="size-3.5 shrink-0" />
                  Open messages
                </Link>
              </Button>
            </section>
          ) : null}

          {!unit.bookable && !unit.rentable ? (
            <section className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground shadow-sm">
              Booking and rental are not available for this space right now.
            </section>
          ) : null}
        </aside>
      </div>

      {unit.rentable ? (
        <UnitHoldingDepositRequestForm
          unit={unit}
          open={rentRequestOpen}
          onOpenChange={setRentRequestOpen}
        />
      ) : null}
    </div>
  );
}
