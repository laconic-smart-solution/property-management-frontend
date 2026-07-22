import { useEffect, useMemo, useState } from "react";
import { Button, ConfirmAlertModal } from "@repo/ui";
import { useParams } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { extractApiErrorMessage } from "../shared/api/extract-api-error-message";
import { bookingService } from "../shared/services/booking.service";
import type { Guest, Reservation } from "../shared/types/booking.types";

export function ReservationDetailPage() {
  const { reservationId = "" } = useParams();
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [tab, setTab] = useState<"OVERVIEW" | "GUESTS" | "ACTIVITY">("OVERVIEW");
  const [confirmAction, setConfirmAction] = useState<{
    status: Reservation["status"];
    title: string;
    description: string;
    destructive?: boolean;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void Promise.all([
      bookingService.getReservation(reservationId),
      bookingService.listGuestsByReservation(reservationId),
    ])
      .then(([r, g]) => {
        if (!cancelled) {
          setReservation(r ?? null);
          setGuests(g);
          setLoadError(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(extractApiErrorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reservationId]);

  const headerActions = useMemo(() => {
    if (!reservation) return null;
    const current = reservation;
    return (
      <>
        {current.status === "PENDING" ? (
          <Button
            type="button"
            onClick={() =>
              setConfirmAction({
                status: "CONFIRMED",
                title: "Confirm reservation?",
                description: `Move ${current.reservation_code} to confirmed status.`,
              })
            }
          >
            Confirm
          </Button>
        ) : null}
        {current.status === "CONFIRMED" ? (
          <Button
            type="button"
            onClick={() =>
              setConfirmAction({
                status: "CHECKED_IN",
                title: "Check in reservation?",
                description: `Mark ${current.reservation_code} as checked in.`,
              })
            }
          >
            Check In
          </Button>
        ) : null}
        {current.status === "CHECKED_IN" ? (
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              setConfirmAction({
                status: "CHECKED_OUT",
                title: "Check out reservation?",
                description: `Mark ${current.reservation_code} as checked out.`,
              })
            }
          >
            Check Out
          </Button>
        ) : null}
        {current.status === "PENDING" || current.status === "CONFIRMED" ? (
          <Button
            type="button"
            variant="destructive"
            onClick={() =>
              setConfirmAction({
                status: "CANCELLED",
                title: "Cancel reservation?",
                description: `Cancel ${current.reservation_code}.`,
                destructive: true,
              })
            }
          >
            Cancel
          </Button>
        ) : null}
      </>
    );
  }, [reservation]);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[{ label: "Booking & Reservation" }, { label: "Reservation" }]}
          title="Loading reservation…"
        />
        <div className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-500">
          Loading reservation…
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[{ label: "Booking & Reservation" }, { label: "Reservation" }]}
          title="Could not load reservation"
        />
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {loadError}
        </div>
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[{ label: "Booking & Reservation" }, { label: "Reservation" }]}
          title="Reservation not found"
        />
        <div className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-500">
          Reservation not found.
        </div>
      </div>
    );
  }

  const current = reservation;

  async function updateStatus(next: Reservation["status"]) {
    try {
      setActionError(null);
      const updated = await bookingService.updateReservationStatus(current.id, next);
      if (updated) setReservation(updated);
    } catch (e: unknown) {
      setActionError(extractApiErrorMessage(e));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Booking & Reservation" },
          { label: current.reservation_code },
        ]}
        title={current.reservation_code}
        description={`Created ${current.created_at.slice(0, 10)} · ${current.status}`}
        actions={headerActions}
      />

      {actionError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {actionError}
        </div>
      ) : null}

      <div className="flex gap-2 border-b border-stone-200">
        {[
          { key: "OVERVIEW", label: "Overview" },
          { key: "GUESTS", label: "Guests" },
          { key: "ACTIVITY", label: "Activity log" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-3 py-2 text-sm ${tab === t.key ? "border-b-2 border-primary text-stone-900" : "text-stone-500"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "OVERVIEW" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 lg:col-span-2">
            <Info label="Status" value={current.status} />
            <Info label="Source" value={current.source} />
            <Info label="Unit" value={current.unit_name} />
            <Info label="Guest" value={current.guest_name} />
            <Info label="Dates" value={`${current.check_in_date} → ${current.check_out_date}`} />
            <Info label="Amount" value={`฿${current.total_amount.toLocaleString()}`} />
            <Info label="Special requests" value={current.special_requests || "—"} />
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <h3 className="mb-3 text-sm font-medium text-stone-700">Stay summary</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <SummaryCard label="Guests" value={current.guest_count} />
              <SummaryCard label="Source" value={current.source} />
              <SummaryCard label="Status" value={current.status} />
              <SummaryCard label="Total" value={`฿${current.total_amount.toLocaleString()}`} />
            </div>
          </div>
        </div>
      ) : null}

      {tab === "GUESTS" ? (
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <h3 className="mb-3 font-medium text-stone-900">Guests</h3>
          <div className="space-y-2 text-sm">
            {guests.map((g) => (
              <div
                key={g.id}
                className={`rounded-md border p-2 ${g.is_primary ? "border-primary/40 bg-primary/5" : "border-stone-100"}`}
              >
                <p className="font-medium">
                  {g.first_name} {g.last_name} {g.is_primary ? "(Primary)" : ""}
                </p>
                <p className="text-stone-500">
                  {g.id_type} •{" "}
                  {g.id_number.length >= 4 ? `****${g.id_number.slice(-4)}` : "—"}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {tab === "ACTIVITY" ? (
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="space-y-4 text-sm">
            <Activity title={`${current.status} — Latest status`} date={new Date().toISOString()} />
            <Activity title="Reservation created" date={current.created_at} />
          </div>
        </div>
      ) : null}
      <ConfirmAlertModal
        open={confirmAction != null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
        title={confirmAction?.title ?? "Confirm action"}
        description={confirmAction?.description}
        destructive={confirmAction?.destructive}
        confirmLabel="Confirm"
        onConfirm={async () => {
          if (!confirmAction) return;
          await updateStatus(confirmAction.status);
        }}
      />
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-sm">
      <span className="text-stone-500">{label}:</span>{" "}
      <span className="text-stone-900">{value}</span>
    </p>
  );
}

function SummaryCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-md border border-stone-100 p-2">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="font-medium text-stone-900">{value}</p>
    </div>
  );
}

function Activity({ title, date }: { title: string; date: string }) {
  return (
    <div>
      <p className="font-medium text-stone-900">{title}</p>
      <p className="text-stone-500">{date.replace("T", " ").replace("Z", "")}</p>
    </div>
  );
}
