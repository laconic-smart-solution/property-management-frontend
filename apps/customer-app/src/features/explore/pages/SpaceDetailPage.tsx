import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Button, Form, FormDateInput } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";
import { useExploreSpace, useExploreUnitImageUrls } from "@customer-app/shared/queries/customer-explore.query";
import { useSubmitCustomerBooking } from "@customer-app/shared/queries/customer-booking.query";

const amenities = [
  "Wi-Fi",
  "Whiteboard",
  "TV / Screen",
  "Power outlets",
  "Air conditioning",
  "Printer access",
] as const;

export function SpaceDetailPage() {
  const navigate = useNavigate();
  const { unitId } = useParams();
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const submitBookingMutation = useSubmitCustomerBooking();
  const spaceQuery = useExploreSpace(unitId);
  const unitImagesQuery = useExploreUnitImageUrls(unitId);
  const unit = spaceQuery.data ?? null;
  const unitImageUrls = unitImagesQuery.data ?? [];
  const loading = spaceQuery.isPending || unitImagesQuery.isPending;
  const error =
    (spaceQuery.isError && extractApiErrorMessage(spaceQuery.error)) ||
    (unitImagesQuery.isError && extractApiErrorMessage(unitImagesQuery.error)) ||
    null;
  const bookingDateForm = useForm<{ bookingDate: string }>({
    defaultValues: {
      bookingDate: new Date().toISOString().slice(0, 10),
    },
  });
  const selectedDate = bookingDateForm.watch("bookingDate");

  useEffect(() => {
    setSelectedImageIndex(0);
  }, [unitId]);

  if (loading) {
    return (
      <p className="text-sm text-muted-foreground">Loading space details…</p>
    );
  }
  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }
  if (!unit) {
    return <p className="text-sm text-muted-foreground">Space not found.</p>;
  }
  const current = unit;

  const slotLabels = [
    "09:00",
    "10:00",
    "11:00",
    "13:00",
    "14:00",
    "15:00",
    "16:00",
    "17:00",
  ];
  const slotSelectable = current.availability !== "unavailable";
  const total = current.hourlyThb * selectedSlots.length;
  const selectedImageUrl = unitImageUrls[selectedImageIndex];

  function toggleSlot(slot: string) {
    if (!slotSelectable) return;
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot],
    );
  }

  async function submitBooking() {
    if (selectedSlots.length === 0) {
      setSubmitError("Please select at least one time slot.");
      return;
    }
    setSubmitError(null);
    try {
      const created = await submitBookingMutation.mutateAsync({
        unitId: current.bookingUnitId || current.id,
        date: selectedDate || new Date().toISOString().slice(0, 10),
        slots: [...selectedSlots].sort(),
        totalPrice: total,
        needApproval: current.needApproval,
        currencyCode: "THB",
      });
      navigate(`/bookings/${created.id}/confirmation`, {
        state: { booking: created },
      });
    } catch (e: unknown) {
      setSubmitError(extractApiErrorMessage(e));
    }
  }

  return (
    <div className="space-y-6">
      {selectedImageUrl ? (
        <img
          src={selectedImageUrl}
          alt={`${current.name} preview`}
          className="h-48 w-full rounded-2xl object-cover"
          loading="lazy"
        />
      ) : (
        <SpacePhotoPlaceholder className="h-48 w-full rounded-2xl" />
      )}
      <div className="-mx-1 flex gap-2 overflow-x-auto">
        {unitImageUrls.length > 0
          ? unitImageUrls.map((url, index) => (
              <button
                key={`${url}-${index}`}
                type="button"
                onClick={() => setSelectedImageIndex(index)}
                className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border ${
                  index === selectedImageIndex
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border"
                }`}
              >
                <img
                  src={url}
                  alt={`${current.name} thumbnail ${index + 1}`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </button>
            ))
          : [1, 2, 3, 4].map((i) => (
              <SpacePhotoPlaceholder
                key={i}
                className="h-16 w-20 shrink-0 rounded-lg"
                label={`${i}`}
              />
            ))}
      </div>
      <div>
        <h1 className="text-xl font-bold text-foreground">{current.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {current.projectName} · {current.buildingName} · {current.floorLabel}
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-lg font-semibold">👥 {current.capacity}</p>
            <p className="text-[10px] text-muted-foreground">Capacity</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-lg font-semibold">📐 {current.areaSqm}</p>
            <p className="text-[10px] text-muted-foreground">sqm</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-xs font-semibold leading-tight">
              {current.type}
            </p>
            <p className="text-[10px] text-muted-foreground">Type</p>
          </div>
        </div>
      </div>
      {/* <SpacePhotoPlaceholder
        className="h-32 w-full rounded-xl"
        label="Floor plan preview"
      /> */}
      <section>
        <h2 className="mb-2 text-sm font-semibold">Availability</h2>
        <p className="text-xs text-muted-foreground">
          Select one or more slots for your booking date.
        </p>
        <div className="mt-3">
          <Form {...bookingDateForm}>
            <FormDateInput
              form={bookingDateForm}
              name="bookingDate"
              label="Booking date"
              required
              wrapperClassName="space-y-1"
              labelClassName="text-xs font-medium text-muted-foreground"
              disabledDate={{
                before: new Date(new Date().setHours(0, 0, 0, 0)),
              }}
            />
          </Form>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {slotLabels.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => toggleSlot(s)}
              disabled={!slotSelectable}
              className={
                !slotSelectable
                  ? "rounded-lg bg-muted py-2 text-xs font-medium text-muted-foreground"
                  : selectedSlots.includes(s)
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
            <dd>{selectedDate}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Time</dt>
            <dd>
              {selectedSlots.length ? selectedSlots.join(", ") : "Select slots"}
            </dd>
          </div>
          <div className="flex justify-between border-t border-border pt-2 font-semibold">
            <dt>Total</dt>
            <dd>฿ {total.toLocaleString()}</dd>
          </div>
          {current.needApproval ? (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Approval</dt>
              <dd>Required</dd>
            </div>
          ) : null}
        </dl>
        {submitError ? (
          <p className="mt-3 text-sm text-destructive">{submitError}</p>
        ) : null}
        <Button
          className="mt-4 w-full"
          onClick={() => void submitBooking()}
          disabled={submitBookingMutation.isPending || !slotSelectable}
        >
          {submitBookingMutation.isPending ? "Submitting…" : "Confirm booking"}
        </Button>
      </div>
    </div>
  );
}
