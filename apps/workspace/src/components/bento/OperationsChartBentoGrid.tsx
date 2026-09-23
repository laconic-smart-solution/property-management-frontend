import {
  ChartBentoTile,
  pickByCode,
  pickByKind,
  RemainingBentoTiles,
  type BentoChartEntry,
  type BentoSectionMeta,
} from "@workspace/components/bento/bento-shared";

/**
 * Operations bento: activity-first. Booking volume is the tall left hero,
 * customer-scoped status widgets stack on the right, then period bars and a
 * trailing revenue line. Catalog-only widgets (e.g. service-offer active/inactive)
 * stay off this grid — they don't change with the customer filter.
 */
export function OperationsChartBentoGrid<TSection extends BentoSectionMeta>({
  entries,
}: {
  entries: BentoChartEntry<TSection>[];
}) {
  const pool = [...entries];
  const bookingVolume =
    pickByCode(pool, "dashboard.booking_volume_trend") ?? pickByKind(pool, "line");
  const bookingStatus =
    pickByCode(pool, "dashboard.booking_status_breakdown") ?? pickByKind(pool, "donut");
  const rentalStatus =
    pickByCode(pool, "dashboard.rental_status_breakdown") ?? pickByKind(pool, "meter");
  const invoiceStatus =
    pickByCode(pool, "dashboard.invoice_status_breakdown") ?? pickByKind(pool, "barlist");
  const rentalExpiring =
    pickByCode(pool, "dashboard.rental_expiring_by_month") ?? pickByKind(pool, "bar");
  const contractExpiring =
    pickByCode(pool, "dashboard.contract_expiring_by_month") ?? pickByKind(pool, "bar");
  const invoiceRevenue =
    pickByCode(pool, "dashboard.invoice_revenue_trend") ?? pickByKind(pool, "line");

  return (
    <div className="grid grid-cols-12 gap-5 lg:grid-rows-[minmax(15rem,1fr)_minmax(15rem,1fr)_minmax(16rem,auto)]">
      {bookingVolume ? (
        <ChartBentoTile
          entry={bookingVolume}
          className="col-span-12 min-h-80 lg:col-span-6 lg:row-span-2"
        />
      ) : null}
      {bookingStatus ? (
        <ChartBentoTile entry={bookingStatus} className="col-span-12 min-h-60 lg:col-span-3" />
      ) : null}
      {rentalStatus ? (
        <ChartBentoTile entry={rentalStatus} className="col-span-12 min-h-60 lg:col-span-3" />
      ) : null}
      {invoiceStatus ? (
        <ChartBentoTile entry={invoiceStatus} className="col-span-12 min-h-60 lg:col-span-6" />
      ) : null}
      {rentalExpiring ? (
        <ChartBentoTile entry={rentalExpiring} className="col-span-12 min-h-64 lg:col-span-3" />
      ) : null}
      {contractExpiring ? (
        <ChartBentoTile entry={contractExpiring} className="col-span-12 min-h-64 lg:col-span-3" />
      ) : null}
      {invoiceRevenue ? (
        <ChartBentoTile entry={invoiceRevenue} className="col-span-12 min-h-64 lg:col-span-6" />
      ) : null}
      <RemainingBentoTiles entries={pool} />
    </div>
  );
}
