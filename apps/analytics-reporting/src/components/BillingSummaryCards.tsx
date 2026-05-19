import { Link } from "react-router-dom";
import { formatMoneyThb } from "../shared/lib/analytics-formatters";
import type { TaxInvoiceSummaryDto } from "../shared/types/invc-tax-invoice-api.types";

type BillingSummaryCardsProps = {
  summary: TaxInvoiceSummaryDto | null;
  revenueHref?: string;
  className?: string;
};

function StatCard({
  label,
  value,
  dotClass,
  borderClass,
  bgClass,
  textClass,
  valueClass,
}: {
  label: string;
  value: number;
  dotClass: string;
  borderClass: string;
  bgClass: string;
  textClass: string;
  valueClass: string;
}) {
  return (
    <div className={`rounded-xl border px-4 py-3 ${borderClass} ${bgClass}`}>
      <div className="flex items-center gap-1.5">
        <span className={`size-2 rounded-full ${dotClass}`} />
        <p className={`text-xs font-medium ${textClass}`}>{label}</p>
      </div>
      <p className={`mt-1 text-2xl font-semibold ${valueClass}`}>{value}</p>
    </div>
  );
}

/** Presentational billing KPI strip (matches admin tax-invoice list summary). */
export function BillingSummaryCards({ summary, revenueHref, className }: BillingSummaryCardsProps) {
  const revenueCard = (
    <div
      className={
        revenueHref
          ? "block h-full rounded-xl border border-[#E7AE59]/30 bg-[#FDF6EB] px-5 py-4 transition-all hover:shadow-md"
          : "h-full rounded-xl border border-[#E7AE59]/30 bg-[#FDF6EB] px-5 py-4"
      }
    >
      <p className="text-xs font-medium text-[#8B6520]">Invoice revenue</p>
      <p className="mt-1 text-2xl font-semibold text-[#8B6520]">
        {formatMoneyThb(summary?.revenue)}
      </p>
      <p className="mt-0.5 text-[10px] text-[#8B6520]/80">Issued + paid in period</p>
    </div>
  );

  return (
    <div className={className}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard
          label="Pending"
          value={summary?.pending ?? 0}
          dotClass="bg-orange-500"
          borderClass="border-orange-200"
          bgClass="bg-orange-50/50"
          textClass="text-orange-700"
          valueClass="text-orange-900"
        />
        <StatCard
          label="Paid"
          value={summary?.paid ?? 0}
          dotClass="bg-emerald-500"
          borderClass="border-emerald-200"
          bgClass="bg-emerald-50/50"
          textClass="text-emerald-700"
          valueClass="text-emerald-900"
        />
        <StatCard
          label="Due soon"
          value={summary?.dueSoon ?? 0}
          dotClass="bg-amber-500"
          borderClass="border-amber-200"
          bgClass="bg-amber-50/50"
          textClass="text-amber-700"
          valueClass="text-amber-900"
        />
        <StatCard
          label="Overdue"
          value={summary?.overdue ?? 0}
          dotClass="bg-rose-500"
          borderClass="border-rose-200"
          bgClass="bg-rose-50/50"
          textClass="text-rose-700"
          valueClass="text-rose-900"
        />
        <StatCard
          label="Recurring"
          value={summary?.recurringCount ?? 0}
          dotClass="bg-indigo-500"
          borderClass="border-indigo-200"
          bgClass="bg-indigo-50/50"
          textClass="text-indigo-700"
          valueClass="text-indigo-900"
        />
        {revenueHref ? <Link to={revenueHref}>{revenueCard}</Link> : revenueCard}
      </div>
    </div>
  );
}
