import { useMemo, useState } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";
import type { CustomerBooking } from "@repo/booking-reservation";
import { useMyCustomerBookings } from "@customer-app/shared/queries/customer-booking.query";
import { useCustomerRentalContractsPage } from "@customer-app/shared/queries/customer-rental-contract.query";
import { RequestServiceDialog } from "@customer-app/features/service-request/components/RequestServiceDialog";
import type { ServiceRequestSourceType } from "@customer-app/shared/types/customer-service-request.types";

type EligibleSource = {
  sourceType: ServiceRequestSourceType;
  sourceId: number;
  label: string;
};

export type RequestServiceFromChatDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: number;
  organizationName: string;
};

export function RequestServiceFromChatDialog({
  open,
  onOpenChange,
  organizationId,
  organizationName,
}: RequestServiceFromChatDialogProps) {
  const bookingsQuery = useMyCustomerBookings({ enabled: open });
  const rentalsQuery = useCustomerRentalContractsPage(1, 50);

  const sources: EligibleSource[] = useMemo(() => {
    const bookings = (bookingsQuery.data ?? []) as CustomerBooking[];
    const fromBookings: EligibleSource[] = bookings
      .filter((b) => b.organization_id === organizationId)
      .map((b) => ({
        sourceType: "CUSTOMER_BOOKING" as const,
        sourceId: Number(b.id),
        label: b.unit_name?.trim() || `Booking ${b.booking_reference || b.id}`,
      }));

    const rentals = rentalsQuery.data?.data ?? [];
    const fromRentals: EligibleSource[] = rentals
      .filter((r) => r.organizationId === organizationId)
      .map((r) => ({
        sourceType: "RENTAL_CONTRACT" as const,
        sourceId: r.id,
        label: `Rental #${r.id}`,
      }));

    return [...fromBookings, ...fromRentals];
  }, [bookingsQuery.data, rentalsQuery.data, organizationId]);

  const [chosen, setChosen] = useState<EligibleSource | null>(null);
  const loading = bookingsQuery.isPending || rentalsQuery.isPending;

  const close = (next: boolean) => {
    if (!next) setChosen(null);
    onOpenChange(next);
  };

  // Exactly one eligible source: skip the picker and go straight to the request form.
  if (sources.length === 1 && !chosen) {
    return (
      <RequestServiceDialog
        open={open}
        onOpenChange={close}
        sourceType={sources[0]!.sourceType}
        sourceId={sources[0]!.sourceId}
        unitLabel={sources[0]!.label}
      />
    );
  }

  if (chosen) {
    return (
      <RequestServiceDialog
        open={open}
        onOpenChange={close}
        sourceType={chosen.sourceType}
        sourceId={chosen.sourceId}
        unitLabel={chosen.label}
      />
    );
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request a service</DialogTitle>
          <DialogDescription>
            Which booking or rental with {organizationName} is this about?
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : sources.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No active bookings or rentals with {organizationName} right now.
          </p>
        ) : (
          <ul className="space-y-2">
            {sources.map((s) => (
              <li key={`${s.sourceType}-${s.sourceId}`}>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setChosen(s)}
                >
                  {s.label}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
