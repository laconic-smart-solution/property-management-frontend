import { useEffect, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  Clock,
  Link2,
  MapPin,
  MessageSquare,
  Ruler,
  ShieldCheck,
  Timer,
  Users,
  Wallet,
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
import {
  formatMinBookingLabel,
  toAmPm,
  toMinutes,
} from "@customer-app/features/explore/lib/space-booking-time";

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
  const [panelTab, setPanelTab] = useState<"book" | "rent">("book");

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
  const activeTab: "book" | "rent" =
    unit.bookable && unit.rentable ? panelTab : unit.bookable ? "book" : "rent";

  const fromMin = toMinutes(space.availableFromTime);
  const toMin = toMinutes(space.availableToTime);
  const hoursLabel =
    fromMin != null && toMin != null
      ? `${toAmPm(fromMin)} – ${toAmPm(toMin)}`
      : "—";
  const dayRate = space.pricePerDay != null && space.pricePerDay > 0 ? space.pricePerDay : 0;
  const keyFacts = [
    { icon: Users, value: String(unit.capacity), label: "Capacity" },
    { icon: Ruler, value: `${unit.areaSqm} sqm`, label: "Area" },
    { icon: Clock, value: hoursLabel, label: "Open hours" },
    {
      icon: Wallet,
      value:
        listedHourlyThb > 0 ? `฿${listedHourlyThb.toLocaleString()}/hr` : "—",
      label: dayRate > 0 ? `Day rate ฿${dayRate.toLocaleString()}` : "Hourly rate",
    },
  ];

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
                : "bg-success-soft text-success ring-success/20",
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                unit.availability === "unavailable"
                  ? "bg-destructive"
                  : "bg-success",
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

        <div className="mt-3 flex items-start justify-between gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {unit.name}
          </h1>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 gap-1.5"
            onClick={() => {
              void navigator.clipboard
                ?.writeText(window.location.href)
                .then(() => showToast.success({ title: "Link copied" }))
                .catch(() => showToast.error({ title: "Could not copy link" }));
            }}
          >
            <Link2 className="size-3.5" aria-hidden />
            Share
          </Button>
        </div>
        {placeLine ? (
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" />
            {placeLine}
          </p>
        ) : null}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.9fr)] lg:items-start">
        <div className="min-w-0 space-y-4 self-start">
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Key facts">
            {keyFacts.map(({ icon: Icon, value, label }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-sm"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                  <Icon className="size-4" aria-hidden />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold tabular-nums text-foreground">{value}</p>
                  <p className="text-[11px] text-muted-foreground">{label}</p>
                </div>
              </div>
            ))}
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

          {unit.bookable ? (
            <section className="rounded-2xl border border-border bg-card shadow-sm">
              <div className="border-b border-border/60 px-5 py-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <ShieldCheck className="size-3.5 text-muted-foreground" />
                  Good to know
                </h2>
              </div>
              <ul className="space-y-3 px-5 py-4 text-sm text-muted-foreground">
                <li className="flex gap-3">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <span>
                    <span className="font-medium text-foreground">
                      {unit.needApproval ? "Manager approval required" : "Instant confirmation"}
                    </span>
                    {" — "}
                    {unit.needApproval
                      ? "the property team reviews your request first; you pay once it is approved."
                      : "your booking is confirmed as soon as you submit it."}
                  </span>
                </li>
                <li className="flex gap-3">
                  <Timer className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <span>
                    <span className="font-medium text-foreground">
                      Minimum booking {formatMinBookingLabel(unit.minimumReservationTimeHours)}
                    </span>
                    {" — "}
                    book in blocks of that length within the open hours.
                  </span>
                </li>
                <li className="flex gap-3">
                  <Wallet className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <span>
                    <span className="font-medium text-foreground">Prices include 7% VAT</span>
                    {" — "}
                    the review step shows the amount before VAT, the VAT, and your total.
                  </span>
                </li>
              </ul>
            </section>
          ) : null}

          <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <SpaceFloorPlanPreview
              floorId={unit.floorId}
              unitId={unit.id}
              floorLabel={unit.floorLabel}
            />
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          {unit.bookable && unit.rentable ? (
            <div
              role="tablist"
              aria-label="How would you like to use this space?"
              className="grid grid-cols-2 rounded-xl bg-muted p-1"
            >
              {(["book", "rent"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === m}
                  onClick={() => setPanelTab(m)}
                  className={cn(
                    "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                    activeTab === m
                      ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {m === "book" ? "Book by the hour" : "Rent monthly"}
                </button>
              ))}
            </div>
          ) : null}

          {unit.bookable && activeTab === "book" ? (
            <>
              <SpaceBookStepperPanel
                unit={unit}
                pending={submitting || submitBookingMutation.isPending}
                signedIn={Boolean(session?.accessToken)}
                slotSelectable={slotSelectable}
                onRequireSignIn={openBookFlow}
                onConfirm={submitBooking}
              />
              <p className="px-1 text-center text-xs text-muted-foreground">
                Need several rooms?{" "}
                <Link
                  className="font-medium text-primary underline-offset-2 hover:underline"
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
                  Open multi-space booking →
                </Link>
              </p>
            </>
          ) : null}

          {unit.rentable && activeTab === "rent" ? (
            <section className="overflow-hidden rounded-2xl border border-brass/35 bg-card shadow-md">
              <div className="h-1 w-full bg-linear-to-r from-brass/70 via-brass to-brass/70" />
              <div className="space-y-4 px-4 py-4 sm:px-5">
                <div>
                  <h2 className="text-base font-semibold text-foreground">Rent this space</h2>
                  <div className="mt-2 flex items-baseline gap-1">
                    {space.listedRentMonthlyThb != null && space.listedRentMonthlyThb > 0 ? (
                      <>
                        <span className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                          ฿{space.listedRentMonthlyThb.toLocaleString()}
                        </span>
                        <span className="text-sm font-medium text-muted-foreground">/ month</span>
                      </>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        Rate confirmed with the property team
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Reserve this unit with a holding deposit while the lease is prepared. You can
                  track and extend the hold from My Spaces.
                </p>
                <Button
                  type="button"
                  className="h-11 w-full"
                  onClick={() => setRentRequestOpen(true)}
                >
                  Request holding deposit
                </Button>
                <Button asChild variant="outline" className="h-10 w-full gap-2">
                  <Link to={appHref("messages")}>
                    <MessageSquare className="size-4 shrink-0" />
                    Chat with the property team
                  </Link>
                </Button>
              </div>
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
