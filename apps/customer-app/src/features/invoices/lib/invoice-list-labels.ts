import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import { customerBookingService } from "@customer-app/shared/services/customer-booking.service";
import { customerLeaseContractService } from "@customer-app/shared/services/customer-lease-contract.service";
import { customerMaintenanceTicketService } from "@customer-app/shared/services/customer-maintenance-ticket.service";
import { customerRentalContractService } from "@customer-app/shared/services/customer-rental-contract.service";
import { customerSvoServiceOfferService } from "@customer-app/shared/services/customer-svo-service-offer.service";
import {
  formatPropertyUnitListTitle,
  formatPropertyUnitLocationLine,
  formatServiceListTitle,
  resolveServiceOfferNames,
} from "@customer-app/features/leases/lib/contract-list-labels";
import {
  contractBundledServiceOfferIds,
  contractLinkedUnitId,
  humanizeBillingCycle,
} from "@customer-app/features/leases/lib/lease-contract-view";
import { rentalContractLinkedUnitId } from "@customer-app/features/leases/lib/rental-contract-view";
import { humanizeRentalBillingCycle } from "@customer-app/features/leases/lib/rental-contract-view";

export type InvoiceRowEnrichment = {
  title: string;
  subtitle: string;
};

export type InvoiceListLabelContext = InvoiceRowEnrichment & {
  categoryLabel: string;
  documentRef: string | null;
};

export function customerInvoiceSourceCategoryLabel(entityType?: string | null): string {
  switch (entityType?.trim().toUpperCase()) {
    case "SERVICE_CONTRACT":
    case "SERVICE_OFFER":
      return "Service agreement";
    case "RENTAL_CONTRACT":
      return "Rental";
    case "CUSTOMER_BOOKING":
      return "Booking";
    case "MAINTENANCE_TICKET":
      return "Maintenance";
    default:
      return "Invoice";
  }
}

function joinSubtitle(parts: Array<string | null | undefined>): string {
  return parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(" · ");
}

async function loadUnitLabel(unitId: number | null): Promise<{
  title: string | null;
  location: string | null;
}> {
  if (unitId == null) {
    return { title: null, location: null };
  }
  try {
    const unit = await prtyUnitService.getById(unitId);
    return {
      title: formatPropertyUnitListTitle(unit),
      location: formatPropertyUnitLocationLine(unit),
    };
  } catch {
    return { title: null, location: null };
  }
}

async function fetchServiceContractEnrichment(
  contractId: number,
): Promise<InvoiceRowEnrichment> {
  const contract = await customerLeaseContractService.getById(contractId);
  const offerIds = contractBundledServiceOfferIds(contract);
  const offers = await Promise.all(
    offerIds.map((id) =>
      customerSvoServiceOfferService.getById(id).catch(() => null),
    ),
  );
  const nameById: Record<number, string> = {};
  offerIds.forEach((id, index) => {
    const name = offers[index]?.serviceName?.trim();
    if (name) nameById[id] = name;
  });
  const serviceTitle = formatServiceListTitle(
    resolveServiceOfferNames(offerIds, nameById),
  );
  const unitId = contractLinkedUnitId(contract, null);
  const unit = await loadUnitLabel(unitId);
  return {
    title: serviceTitle ?? unit.title ?? "Service agreement",
    subtitle: joinSubtitle([
      unit.location ?? unit.title,
      humanizeBillingCycle(contract.billingCycle),
    ]),
  };
}

async function fetchServiceOfferEnrichment(
  entityId: number,
): Promise<InvoiceRowEnrichment> {
  try {
    const offer = await customerSvoServiceOfferService.getById(entityId);
    return {
      title: offer.serviceName?.trim() || "Service agreement",
      subtitle: joinSubtitle([humanizeBillingCycle(offer.billingCycle)]),
    };
  } catch {
    return fetchServiceContractEnrichment(entityId);
  }
}

async function fetchRentalContractEnrichment(
  contractId: number,
): Promise<InvoiceRowEnrichment> {
  const contract = await customerRentalContractService.getById(contractId);
  const unitId = rentalContractLinkedUnitId(contract);
  const unit = await loadUnitLabel(unitId);
  return {
    title: unit.title ?? "Rental agreement",
    subtitle: joinSubtitle([
      unit.location,
      humanizeRentalBillingCycle(contract.billingCycle),
    ]),
  };
}

async function fetchBookingEnrichment(
  bookingId: number,
  bookingReference?: string,
): Promise<InvoiceRowEnrichment> {
  try {
    const booking = await customerBookingService.getMyBookingById(String(bookingId));
    const unitName = booking?.unit_name?.trim();
    const ref = bookingReference?.trim() || booking?.booking_reference?.trim();
    return {
      title: unitName || "Space booking",
      subtitle: joinSubtitle([
        ref ? `Ref ${ref}` : null,
        booking?.booking_date
          ? new Date(booking.booking_date).toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
            })
          : null,
      ]),
    };
  } catch {
    const ref = bookingReference?.trim();
    return {
      title: "Space booking",
      subtitle: ref ? `Ref ${ref}` : "Booking invoice",
    };
  }
}

async function fetchMaintenanceEnrichment(
  ticketId: number,
): Promise<InvoiceRowEnrichment> {
  try {
    const ticket = await customerMaintenanceTicketService.getMineById(String(ticketId));
    const title =
      ticket.title?.trim() && ticket.title !== "-"
        ? ticket.title.trim()
        : ticket.feeTypeName?.trim() || "Maintenance request";
    return {
      title,
      subtitle: joinSubtitle([
        ticket.feeTypeName?.trim(),
        ticket.ticketNumber?.trim() && ticket.ticketNumber !== "-"
          ? `#${ticket.ticketNumber.trim()}`
          : null,
      ]),
    };
  } catch {
    return {
      title: "Maintenance request",
      subtitle: "Maintenance invoice",
    };
  }
}

export async function fetchInvoiceRowEnrichment(
  entityType: string,
  entityId: number,
  bookingReference?: string,
): Promise<InvoiceRowEnrichment> {
  const et = entityType.trim().toUpperCase();
  switch (et) {
    case "SERVICE_CONTRACT":
      return fetchServiceContractEnrichment(entityId);
    case "SERVICE_OFFER":
      return fetchServiceOfferEnrichment(entityId);
    case "RENTAL_CONTRACT":
      return fetchRentalContractEnrichment(entityId);
    case "CUSTOMER_BOOKING":
      return fetchBookingEnrichment(entityId, bookingReference);
    case "MAINTENANCE_TICKET":
      return fetchMaintenanceEnrichment(entityId);
    default:
      return {
        title: customerInvoiceSourceCategoryLabel(et),
        subtitle: "Tax invoice",
      };
  }
}

export function fallbackInvoiceListLabels(
  row: {
    sourceEntityType?: string;
    bookingReference?: string;
    invoiceNumber?: string;
  },
): InvoiceListLabelContext {
  const categoryLabel = customerInvoiceSourceCategoryLabel(row.sourceEntityType);
  const ref = row.bookingReference?.trim();
  return {
    categoryLabel,
    title: categoryLabel,
    subtitle: ref ? `Ref ${ref}` : "Tax invoice",
    documentRef: row.invoiceNumber?.trim() || null,
  };
}

export function buildInvoiceListLabels(
  row: {
    sourceEntityType?: string;
    entityId?: number;
    bookingReference?: string;
    invoiceNumber?: string;
  },
  enrichment: InvoiceRowEnrichment | undefined,
): InvoiceListLabelContext {
  const categoryLabel = customerInvoiceSourceCategoryLabel(row.sourceEntityType);
  const documentRef = row.invoiceNumber?.trim() || null;
  if (enrichment) {
    return {
      categoryLabel,
      title: enrichment.title,
      subtitle: enrichment.subtitle || categoryLabel,
      documentRef,
    };
  }
  return fallbackInvoiceListLabels(row);
}

/** Customer-facing manual-pay / dialog label. */
export function invoiceDisplayLabel(labels: InvoiceListLabelContext): string {
  return labels.title;
}
