import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  FileSignature,
  Lock,
  MessageSquareText,
  ShieldAlert,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@repo/ui";

export type ExecutiveCompositeData = {
  contracts?: {
    committedMonthlyValue: number;
    activeCount: number;
    rentalCount: number;
    serviceCount: number;
    expiringIn30Days: number;
    holdingDepositsAmount: number;
    holdingDepositsCount: number;
  };
  cashFlow?: {
    collectionRatePercent: number;
    overdueHighRiskAmount: number;
    expectedInflow7Days: number;
    invoicesDueSoonCount: number;
  };
  tenants?: {
    activeTenantsCount: number;
    newThisMonth: number;
    retentionRatePercent: number;
    unansweredChatsCount: number;
    avgResponseTimeMinutes: number;
  };
};

const DEFAULT_DATA: ExecutiveCompositeData = {
  contracts: {
    committedMonthlyValue: 1450000,
    activeCount: 42,
    rentalCount: 28,
    serviceCount: 14,
    expiringIn30Days: 3,
    holdingDepositsAmount: 120000,
    holdingDepositsCount: 5,
  },
  cashFlow: {
    collectionRatePercent: 94.8,
    overdueHighRiskAmount: 85000,
    expectedInflow7Days: 320000,
    invoicesDueSoonCount: 14,
  },
  tenants: {
    activeTenantsCount: 128,
    newThisMonth: 8,
    retentionRatePercent: 96.2,
    unansweredChatsCount: 3,
    avgResponseTimeMinutes: 8,
  },
};

export function ExecutiveCompositeCards({
  data = DEFAULT_DATA,
}: {
  data?: ExecutiveCompositeData;
}) {
  const contracts = data.contracts ?? DEFAULT_DATA.contracts!;
  const cashFlow = data.cashFlow ?? DEFAULT_DATA.cashFlow!;
  const tenants = data.tenants ?? DEFAULT_DATA.tenants!;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Card 1: Contracts & Leasing Portfolio */}
      <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-stone-800 dark:bg-stone-900">
        <div>
          {/* Card Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
                <FileSignature className="size-4" />
              </div>
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Contracts & Leasing
              </span>
            </div>
            <span className="inline-flex items-center rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
              {contracts.activeCount} Active
            </span>
          </div>

          {/* Hero Metric */}
          <div className="mt-3.5 space-y-0.5">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tracking-tight text-stone-900 dark:text-white">
                ฿{contracts.committedMonthlyValue.toLocaleString()}
              </span>
              <span className="text-xs font-medium text-stone-500">/ mo</span>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Committed lease value · {contracts.rentalCount} Rental · {contracts.serviceCount} Service
            </p>
          </div>
        </div>

        {/* Bottom Multi-Metric Split */}
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
          <div className="rounded-lg border border-amber-200/80 bg-amber-50/60 p-2.5 dark:border-amber-900/50 dark:bg-amber-950/30">
            <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
              <AlertTriangle className="size-3.5 shrink-0" />
              <span className="text-xs font-semibold">
                {contracts.expiringIn30Days} Expiring in 30d
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-amber-700/90 dark:text-amber-400/80">
              Renewal action req.
            </p>
          </div>

          <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-2.5 dark:border-stone-800 dark:bg-stone-800/50">
            <div className="flex items-center gap-1.5 text-stone-800 dark:text-stone-200">
              <Lock className="size-3.5 shrink-0 text-stone-500" />
              <span className="text-xs font-semibold">
                ฿{(contracts.holdingDepositsAmount / 1000).toFixed(0)}k Escrow
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
              {contracts.holdingDepositsCount} Holding deposits
            </p>
          </div>
        </div>
      </div>

      {/* Card 2: Cash Collection & AR Risk */}
      <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-stone-800 dark:bg-stone-900">
        <div>
          {/* Card Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                <Wallet className="size-4" />
              </div>
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Cash Flow & AR Risk
              </span>
            </div>
            {cashFlow.overdueHighRiskAmount > 0 ? (
              <span className="inline-flex items-center rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
                ฿{(cashFlow.overdueHighRiskAmount / 1000).toFixed(0)}k Overdue &gt;30d
              </span>
            ) : null}
          </div>

          {/* Hero Metric */}
          <div className="mt-3.5 space-y-0.5">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tracking-tight text-stone-900 dark:text-white">
                {cashFlow.collectionRatePercent.toFixed(1)}%
              </span>
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                Collection Rate
              </span>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              On-time invoice payment efficiency across active leases
            </p>
          </div>
        </div>

        {/* Bottom Highlight Bar */}
        <div className="mt-4 border-t border-stone-100 pt-3 dark:border-stone-800">
          <div className="flex items-center justify-between rounded-lg border border-emerald-200/80 bg-emerald-50/60 px-3 py-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <div className="flex items-center gap-2">
              <TrendingUp className="size-4 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                  ฿{cashFlow.expectedInflow7Days.toLocaleString()} Expected Inflow
                </p>
                <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
                  {cashFlow.invoicesDueSoonCount} invoices maturing in the next 7 days
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card 3: Tenant Community & Care */}
      <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-stone-800 dark:bg-stone-900">
        <div>
          {/* Card Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                <Users className="size-4" />
              </div>
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Tenants & Community
              </span>
            </div>
            <span className="inline-flex items-center rounded-full bg-teal-500/15 px-2.5 py-0.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
              +{tenants.newThisMonth} this month
            </span>
          </div>

          {/* Hero Metric */}
          <div className="mt-3.5 space-y-0.5">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tracking-tight text-stone-900 dark:text-white">
                {tenants.activeTenantsCount}
              </span>
              <span className="text-xs font-medium text-stone-500">Active Tenants</span>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {tenants.retentionRatePercent.toFixed(1)}% Retention rate · High loyalty / low turnover
            </p>
          </div>
        </div>

        {/* Bottom Support Response Bar */}
        <div className="mt-4 border-t border-stone-100 pt-3 dark:border-stone-800">
          <div className="flex items-center justify-between rounded-lg border border-indigo-200/80 bg-indigo-50/60 px-3 py-2.5 dark:border-indigo-900/50 dark:bg-indigo-950/30">
            <div className="flex items-center gap-2">
              <MessageSquareText className="size-4 text-indigo-600 dark:text-indigo-400" />
              <div>
                <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                  {tenants.unansweredChatsCount} Unanswered Support Chats
                </p>
                <p className="text-[11px] text-indigo-700/80 dark:text-indigo-400/80">
                  Average staff response time: {tenants.avgResponseTimeMinutes} mins
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
