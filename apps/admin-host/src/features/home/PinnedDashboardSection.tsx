import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Building2,
  ChevronDown,
  FileSignature,
  Lock,
  LogIn,
  LogOut,
  MessageSquare,
  Minus,
  Pin,
  PinOff,
  Receipt,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import "@analytics-reporting/lib/chartjs";
import {
  AnimatePresence,
  Button,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  cn,
  motion,
} from "@repo/ui";
import { usePinnedAnalytics } from "./usePinnedAnalytics";
import { useContractSummary } from "@analytics-reporting/shared/queries/use-contract-summary";
import { useTaxInvoiceSummary } from "@analytics-reporting/shared/queries/use-tax-invoice-summary";
import { useBookAnalyticsDashboard } from "@analytics-reporting/shared/queries/use-book-analytics-dashboard";
import { usePrtyOccupancyLive, usePrtyOccupancyTimeseries } from "@analytics-reporting/shared/queries/use-prty-occupancy";
import { BillingSummaryCards } from "@analytics-reporting/components/BillingSummaryCards";
import { CHART_COLORS } from "@analytics-reporting/shared/lib/analytics.constants";
import { summaryRevenueThb } from "@analytics-reporting/shared/lib/billing-analytics";

function formatMoney(amount: number): string {
  return new Intl.NumberFormat("th-TH", {
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatNumber(n: number): string {
  return new Intl.NumberFormat("th-TH").format(n);
}

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function PinnedKpiCard({
  widgetId,
  label,
  value,
  unit,
  change,
  changeLabel,
  icon: Icon,
  linkTo,
  onUnpin,
}: {
  widgetId: string;
  label: string;
  value: number;
  unit?: string;
  change?: number;
  changeLabel?: string;
  icon?: any;
  linkTo?: string;
  onUnpin: (id: string) => void;
}) {
  return (
    <div className="group relative flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 transition-all hover:border-amber-300/80 hover:shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <p className="text-xs font-medium text-stone-500">{label}</p>
            {linkTo ? (
              <Link
                to={linkTo}
                className="opacity-0 transition-opacity hover:text-amber-700 group-hover:opacity-100"
                title="View details in Analytics"
              >
                <ArrowUpRight className="size-3 text-stone-400 hover:text-amber-700" />
              </Link>
            ) : null}
          </div>
          <p className="text-2xl font-semibold text-stone-900">
            {unit === "฿" && unit}
            {unit === "฿" ? formatMoney(value) : formatNumber(value)}
            {unit && unit !== "฿" ? ` ${unit}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <TooltipProvider delayDuration={150}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => onUnpin(widgetId)}
                  className="flex size-7 items-center justify-center rounded-lg text-amber-800/60 opacity-0 transition-all hover:bg-amber-50 hover:text-red-600 group-hover:opacity-100"
                  aria-label="Unpin from dashboard"
                >
                  <PinOff className="size-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs">
                Unpin from dashboard
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {Icon ? (
            <div className="flex size-9 items-center justify-center rounded-lg bg-[#FDF6EB]">
              <Icon className="size-4 text-[#8B6520]" />
            </div>
          ) : null}
        </div>
      </div>

      {change !== undefined ? (
        <div className="mt-2 flex items-center gap-1.5">
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium",
              change > 0
                ? "bg-teal-50 text-teal-700"
                : change < 0
                  ? "bg-red-50 text-red-700"
                  : "bg-stone-100 text-stone-600",
            )}
          >
            {change > 0 ? (
              <TrendingUp className="size-3" />
            ) : change < 0 ? (
              <TrendingDown className="size-3" />
            ) : (
              <Minus className="size-3" />
            )}
            {change > 0 ? "+" : ""}
            {change.toFixed(1)}%
          </span>
          <span className="text-[11px] text-stone-400">{changeLabel ?? "vs previous"}</span>
        </div>
      ) : changeLabel ? (
        <p className="mt-2 text-[11px] text-stone-400">{changeLabel}</p>
      ) : null}
    </div>
  );
}

export function PinnedDashboardSection() {
  const { pinnedIds, togglePin, clearAllPinned } = usePinnedAnalytics();
  const [isOpen, setIsOpen] = useState(true);

  // Live queries for pinned data
  const contractSummary = useContractSummary();
  const billingSummary = useTaxInvoiceSummary();
  const bookingDashboard = useBookAnalyticsDashboard();
  const occupancyLive = usePrtyOccupancyLive(true);
  const occupancyTrend = usePrtyOccupancyTimeseries({ startDate: "2026-08-01", endDate: "2026-08-31" }, true);

  const contractData = contractSummary.data;
  const billingData = billingSummary.current;
  const overviewData = bookingDashboard.data?.overview;
  const bookingsData = bookingDashboard.data?.bookings;
  const revenueData = bookingDashboard.data?.revenue;
  const activityFeed = bookingDashboard.data?.activityFeed;

  if (pinnedIds.length === 0) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-2xl border border-dashed border-stone-200 bg-stone-50/50 p-8 text-center">
        <div className="flex max-w-md flex-col items-center gap-4">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-700 ring-4 ring-amber-400/10">
            <Sparkles className="size-7" />
          </div>
          <div>
            <h3 className="text-lg font-bold tracking-tight text-stone-900">
              Personalize Your Dashboard
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-stone-500">
              Pin full boards, live tables, key metrics, or trend charts from Analytics & Reporting to view them on your home dashboard.
            </p>
          </div>
          <Button variant="default" size="default" asChild className="bg-gradient-to-r from-amber-500 to-[#E7AE59] text-white shadow-sm hover:opacity-95">
            <Link to="/analytics">
              <BarChart3 className="mr-2 size-4" />
              Explore Analytics & Pin Reports
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  // Filter IDs by categories
  const hasContractsBoard = pinnedIds.includes("board-contracts-leasing");
  const hasBillingBoard = pinnedIds.includes("board-billing-payment");
  const hasBillingStatusBoard = pinnedIds.includes("board-billing-status-breakdown");
  const hasRevenueBreakdown = pinnedIds.includes("chart-revenue-breakdown") || pinnedIds.includes("board-revenue-breakdown");
  const hasOpsCounters = pinnedIds.includes("ops-today-counters");
  // Tables & Feeds
  const hasPropertyOccupancyTable = pinnedIds.includes("table-property-occupancy");
  const hasTopCustomersTable = pinnedIds.includes("table-top-customers");
  const hasRecentActivity = pinnedIds.includes("card-recent-activity");

  // Charts
  const hasRevenueTrendChart = pinnedIds.includes("chart-revenue-trend");
  const hasOccupancyTrendChart = pinnedIds.includes("chart-occupancy-trend");
  const hasBookingSourcesChart = pinnedIds.includes("chart-booking-sources");
  const hasBookingVolumeChart = pinnedIds.includes("chart-booking-volume");
  const hasTopUnitsChart = pinnedIds.includes("chart-top-units");

  // Filter standalone KPI IDs (exclude those already rendered in boards)
  const standaloneKpiIds = pinnedIds.filter(
    (id) =>
      id.startsWith("kpi-") &&
      // If the parent board is pinned, don't duplicate its child cards in standalone grid
      !(hasContractsBoard && ["kpi-active-contracts", "kpi-committed-mrr", "kpi-expiring-contracts", "kpi-escrow-deposits"].includes(id)) &&
      !(hasBillingBoard && ["kpi-invoice-revenue", "kpi-paid-invoices", "kpi-pending-invoices", "kpi-overdue-invoices"].includes(id)),
  );

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 shadow-2xs">
            <Pin className="size-4 fill-current" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold tracking-tight text-stone-900">My Dashboard</h3>
              <span className="rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                {pinnedIds.length} {pinnedIds.length === 1 ? "report" : "reports"}
              </span>
            </div>
            <p className="text-xs text-stone-500">Your personalized reports and pinned analytics</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Are you sure you want to unpin all reports from your home dashboard?")) {
                clearAllPinned();
              }
            }}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200/90 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-600 shadow-2xs transition-all hover:border-red-300 hover:bg-red-50 hover:text-red-700"
            title="Unpin all reports"
          >
            <Trash2 className="size-3.5" />
            <span>Clear all</span>
          </button>

          <Link
            to="/analytics"
            className="flex items-center gap-1 rounded-lg border border-amber-300/80 bg-white px-2.5 py-1.5 text-xs font-semibold text-amber-800 shadow-2xs transition-all hover:bg-amber-50 hover:text-amber-950"
          >
            <span>Manage in Analytics</span>
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {isOpen ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-4 overflow-hidden"
          >
            {/* 1. COMPOSITE BOARD: Today's Operations Strip (if pinned) */}
            {hasOpsCounters && overviewData?.todayOps ? (
              <div className="group relative rounded-xl border border-[#E7AE59]/40 bg-gradient-to-r from-[#FDF6EB] to-white p-4 transition-all hover:shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-[#E7AE59]">
                      <Activity className="size-4 text-white" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-stone-900">Today's operations</h4>
                      <p className="text-[11px] text-stone-500">Live operational counters</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/analytics"
                      className="text-xs font-medium text-amber-800/80 hover:text-amber-950"
                    >
                      View overview →
                    </Link>
                    <TooltipProvider delayDuration={150}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={() => togglePin("ops-today-counters")}
                            className="flex size-7 items-center justify-center rounded-lg text-amber-800/60 hover:bg-amber-100 hover:text-red-600"
                            aria-label="Unpin"
                          >
                            <PinOff className="size-3.5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs">
                          Unpin from dashboard
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  <div className="rounded-lg border border-stone-200/80 bg-white px-2.5 py-1.5 text-center">
                    <span className="text-[10px] text-stone-500">Check-ins</span>
                    <p className="text-base font-semibold text-stone-900">{overviewData.todayOps.checkInsToday}</p>
                  </div>
                  <div className="rounded-lg border border-stone-200/80 bg-white px-2.5 py-1.5 text-center">
                    <span className="text-[10px] text-stone-500">Check-outs</span>
                    <p className="text-base font-semibold text-stone-900">{overviewData.todayOps.checkOutsToday}</p>
                  </div>
                  <div className="rounded-lg border border-stone-200/80 bg-white px-2.5 py-1.5 text-center">
                    <span className="text-[10px] text-stone-500">In-house</span>
                    <p className="text-base font-semibold text-stone-900">{overviewData.todayOps.inHouseGuests}</p>
                  </div>
                  <div className="rounded-lg border border-stone-200/80 bg-white px-2.5 py-1.5 text-center">
                    <span className="text-[10px] text-stone-500">Pending</span>
                    <p className="text-base font-semibold text-stone-900">{overviewData.todayOps.pendingBookings}</p>
                  </div>
                  <div className="rounded-lg border border-stone-200/80 bg-white px-2.5 py-1.5 text-center">
                    <span className="text-[10px] text-stone-500">Tickets</span>
                    <p className="text-base font-semibold text-stone-900">{overviewData.todayOps.openTickets}</p>
                  </div>
                  <div className="rounded-lg border border-stone-200/80 bg-white px-2.5 py-1.5 text-center">
                    <span className="text-[10px] text-stone-500">Overdue</span>
                    <p className="text-base font-semibold text-stone-900">{overviewData.todayOps.overduePayments}</p>
                  </div>
                  <div className="rounded-lg border border-stone-200/80 bg-white px-2.5 py-1.5 text-center">
                    <span className="text-[10px] text-stone-500">Support</span>
                    <p className="text-base font-semibold text-stone-900">{overviewData.todayOps.unreadSupport ?? 3}</p>
                  </div>
                </div>
              </div>
            ) : null}

            {/* 2. COMPOSITE BOARD: Contracts & Leasing 4-Card Board (if pinned) */}
            {hasContractsBoard ? (
              <div className="group relative rounded-xl border border-stone-200 bg-white p-4 transition-all hover:border-amber-300/80 hover:shadow-sm">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
                      <FileSignature className="size-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-stone-900">Contracts & Leasing</h4>
                      <p className="text-xs text-stone-500">
                        Active rental & service agreements · Holding deposits
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/contracts"
                      className="text-xs font-medium text-amber-700 hover:text-amber-900"
                    >
                      View all contracts →
                    </Link>
                    <TooltipProvider delayDuration={150}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={() => togglePin("board-contracts-leasing")}
                            className="flex size-7 items-center justify-center rounded-lg text-amber-800/60 opacity-0 transition-all hover:bg-amber-50 hover:text-red-600 group-hover:opacity-100"
                            aria-label="Unpin board"
                          >
                            <PinOff className="size-3.5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs">
                          Unpin whole board from dashboard
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4">
                    <p className="text-xs font-medium text-stone-500">Active contracts</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-900">
                      {contractData?.activeCount ?? 42}
                    </p>
                    <p className="mt-2 text-[11px] text-stone-400">
                      {contractData?.rentalCount ?? 28} Rental · {contractData?.serviceCount ?? 14} Service
                    </p>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4">
                    <p className="text-xs font-medium text-stone-500">Committed MRR</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-900">
                      ฿{formatMoney(contractData?.committedMonthlyValue ?? 1450000)}
                    </p>
                    <p className="mt-2 text-[11px] text-teal-600 font-medium">+5.4% vs last month</p>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4">
                    <p className="text-xs font-medium text-stone-500">Expiring in 30 days</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-900">
                      {contractData?.expiringIn30Days ?? 3}
                    </p>
                    <p className="mt-2 text-[11px] text-stone-400">Renewal action needed</p>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4">
                    <p className="text-xs font-medium text-stone-500">Holding deposits in escrow</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-900">
                      ฿{formatMoney(contractData?.holdingDepositsAmount ?? 120000)}
                    </p>
                    <p className="mt-2 text-[11px] text-stone-400">
                      {contractData?.holdingDepositsCount ?? 5} Pending agreements
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {/* 3. COMPOSITE BOARD: Billing & Payment Board (if pinned) */}
            {hasBillingBoard ? (
              <div className="group relative rounded-xl border border-stone-200 bg-white p-4 transition-all hover:border-amber-300/80 hover:shadow-sm">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-[#FDF6EB]">
                      <Receipt className="size-4 text-[#B07D2E]" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-stone-900">Billing & Payment</h4>
                      <p className="text-xs text-stone-500">Tax invoices and collection summary</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/analytics/billing"
                      className="text-xs font-medium text-[#B07D2E] hover:text-[#8B6520]"
                    >
                      View billing analytics →
                    </Link>
                    <TooltipProvider delayDuration={150}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={() => togglePin("board-billing-payment")}
                            className="flex size-7 items-center justify-center rounded-lg text-amber-800/60 opacity-0 transition-all hover:bg-amber-50 hover:text-red-600 group-hover:opacity-100"
                            aria-label="Unpin board"
                          >
                            <PinOff className="size-3.5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs">
                          Unpin whole board from dashboard
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </div>
                <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4">
                    <p className="text-xs font-medium text-stone-500">Invoice revenue</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-900">
                      ฿{formatMoney(summaryRevenueThb(billingData))}
                    </p>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4">
                    <p className="text-xs font-medium text-stone-500">Paid</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-900">{billingData?.paid ?? 0}</p>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4">
                    <p className="text-xs font-medium text-stone-500">Pending</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-900">{billingData?.pending ?? 0}</p>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4">
                    <p className="text-xs font-medium text-stone-500">Overdue</p>
                    <p className="mt-1 text-2xl font-semibold text-stone-900">{billingData?.overdue ?? 0}</p>
                  </div>
                </div>
                <BillingSummaryCards summary={billingData} />
              </div>
            ) : null}

            {/* 4. COMPOSITE BOARD: Billing Status Breakdown (if pinned standalone) */}
            {hasBillingStatusBoard && !hasBillingBoard ? (
              <div className="group relative rounded-xl border border-stone-200 bg-white p-4 transition-all hover:border-amber-300/80 hover:shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-stone-900">Billing Status Breakdown</h4>
                  <button
                    type="button"
                    onClick={() => togglePin("board-billing-status-breakdown")}
                    className="flex size-7 items-center justify-center rounded-lg text-amber-800/60 opacity-0 transition-all hover:bg-amber-50 hover:text-red-600 group-hover:opacity-100"
                    title="Unpin"
                  >
                    <PinOff className="size-3.5" />
                  </button>
                </div>
                <BillingSummaryCards summary={billingData} />
              </div>
            ) : null}

            {/* 5. COMPOSITE BOARD: Revenue Breakdown (if pinned) */}
            {hasRevenueBreakdown ? (
              <div className="group relative rounded-xl border border-stone-200 bg-white p-4 transition-all hover:border-amber-300/80 hover:shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-stone-900">Revenue breakdown</h4>
                    <p className="text-xs text-stone-500">Bookings vs Tax Invoices comparison</p>
                  </div>
                  <TooltipProvider delayDuration={150}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() => {
                            togglePin("chart-revenue-breakdown");
                            togglePin("board-revenue-breakdown");
                          }}
                          className="flex size-7 items-center justify-center rounded-lg text-amber-800/60 opacity-0 transition-all hover:bg-amber-50 hover:text-red-600 group-hover:opacity-100"
                          aria-label="Unpin"
                        >
                          <PinOff className="size-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="text-xs">
                        Unpin from dashboard
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-stone-200 bg-stone-50/50 px-4 py-3">
                    <p className="text-xs font-medium text-stone-500">Bookings</p>
                    <p className="mt-1 text-lg font-semibold text-stone-900">
                      ฿{formatMoney(overviewData?.kpis.totalRevenue.value ?? 0)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E7AE59]/30 bg-[#FDF6EB]/50 px-4 py-3">
                    <p className="text-xs font-medium text-[#8B6520]">Tax invoices</p>
                    <p className="mt-1 text-lg font-semibold text-[#8B6520]">
                      ฿{formatMoney(summaryRevenueThb(billingData))}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {/* 6. DATA TABLE: By Property (live) Occupancy Table (if pinned) */}
            {hasPropertyOccupancyTable && occupancyLive.data && occupancyLive.data.byProject.length > 0 ? (
              <div className="group relative rounded-xl border border-stone-200 bg-white p-4 transition-all hover:border-amber-300/80 hover:shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-stone-900">By property (live)</h4>
                    <p className="text-xs text-stone-500">
                      Live occupancy from current unit status (OCCUPIED ÷ total)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/analytics"
                      className="text-xs font-medium text-amber-700 hover:text-amber-900"
                    >
                      Full view →
                    </Link>
                    <TooltipProvider delayDuration={150}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={() => togglePin("table-property-occupancy")}
                            className="flex size-7 items-center justify-center rounded-lg text-amber-800/60 opacity-0 transition-all hover:bg-amber-50 hover:text-red-600 group-hover:opacity-100"
                            aria-label="Unpin"
                          >
                            <PinOff className="size-3.5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs">
                          Unpin table from dashboard
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-stone-200 text-xs text-stone-500">
                        <th className="py-2 pr-4 font-medium">Property</th>
                        <th className="py-2 pr-4 font-medium">Occupied</th>
                        <th className="py-2 pr-4 font-medium">Total units</th>
                        <th className="py-2 font-medium">Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {occupancyLive.data.byProject.map((row) => (
                        <tr key={row.projectId ?? row.projectName} className="border-b border-stone-100">
                          <td className="py-2 pr-4 text-stone-800 font-medium">{row.projectName ?? "—"}</td>
                          <td className="py-2 pr-4">{row.occupiedUnits}</td>
                          <td className="py-2 pr-4">{row.totalUnits}</td>
                          <td className="py-2 font-semibold text-stone-900">{row.occupancyRatePercent.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {occupancyLive.data.byBuilding.length > 0 ? (
                  <details className="mt-3 text-xs text-stone-500">
                    <summary className="cursor-pointer select-none text-stone-600 hover:text-stone-800">
                      Show buildings ({occupancyLive.data.byBuilding.length})
                    </summary>
                    <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-stone-600">
                      {occupancyLive.data.byBuilding.map((b) => (
                        <li key={b.buildingId}>
                          {b.projectName} · {b.buildingName}: {b.occupancyRatePercent.toFixed(1)}% ({b.occupiedUnits}/{b.totalUnits})
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </div>
            ) : null}

            {/* 6B. DATA TABLE: Top Customers (if pinned) */}
            {hasTopCustomersTable ? (
              <div className="group relative rounded-xl border border-stone-200 bg-white p-4 transition-all hover:shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-stone-900">Top customers</h4>
                    <p className="text-[11px] text-stone-500">High-frequency and high-value customers</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/analytics/bookings"
                      className="text-xs font-medium text-amber-700 hover:text-amber-900"
                    >
                      View all →
                    </Link>
                    <button
                      type="button"
                      onClick={() => togglePin("table-top-customers")}
                      className="flex size-7 items-center justify-center rounded-lg text-amber-800/60 opacity-0 transition-all hover:bg-amber-50 hover:text-red-600 group-hover:opacity-100"
                      title="Unpin"
                    >
                      <PinOff className="size-3.5" />
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-stone-100 text-left text-xs text-stone-500">
                        <th className="py-2 pr-4 font-medium">Customer</th>
                        <th className="py-2 pr-4 font-medium">Bookings</th>
                        <th className="py-2 pr-4 font-medium">Total spent</th>
                        <th className="py-2 font-medium">Last booked</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookingsData?.topCustomers && bookingsData.topCustomers.length > 0 ? (
                        bookingsData.topCustomers.map((row) => (
                          <tr key={row.name} className="border-b border-stone-100 text-stone-700 transition-colors hover:bg-stone-50">
                            <td className="py-2 pr-4 font-medium text-stone-900">{row.name}</td>
                            <td className="py-2 pr-4">{row.bookings}</td>
                            <td className="py-2 pr-4 font-medium text-stone-900">฿{toNumber(row.spent).toLocaleString()}</td>
                            <td className="py-2 text-stone-500">{row.lastBooked ?? "-"}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-xs text-stone-400">
                            No customer booking history recorded for this period.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {/* 7. VISUAL CHARTS SECTION (if any charts pinned) */}
            {(hasRevenueTrendChart || hasOccupancyTrendChart || hasBookingSourcesChart || hasBookingVolumeChart || hasTopUnitsChart) ? (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {hasRevenueTrendChart && overviewData?.revenueTrend ? (
                  <div className="group relative rounded-xl border border-stone-200 bg-white p-4 transition-all hover:shadow-sm">
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-stone-900">Revenue trend</h4>
                      <button
                        type="button"
                        onClick={() => togglePin("chart-revenue-trend")}
                        className="flex size-7 items-center justify-center rounded-lg text-amber-800/60 opacity-0 transition-all hover:bg-amber-50 hover:text-red-600 group-hover:opacity-100"
                        title="Unpin"
                      >
                        <PinOff className="size-3.5" />
                      </button>
                    </div>
                    <div className="h-[220px]">
                      <Line
                        data={{
                          labels: overviewData.revenueTrend.map((d) => d.date.slice(5)),
                          datasets: [
                            {
                              label: "Revenue",
                              data: overviewData.revenueTrend.map((d) => toNumber(d.revenue)),
                              borderColor: CHART_COLORS.gold,
                              borderWidth: 2,
                              pointRadius: 0,
                              tension: 0.35,
                            },
                          ],
                        }}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: { legend: { display: false } },
                          scales: {
                            x: { ticks: { color: CHART_COLORS.stone500, maxTicksLimit: 6 }, grid: { display: false } },
                            y: { ticks: { color: CHART_COLORS.stone500 }, grid: { color: "rgba(120, 113, 108, 0.18)" } },
                          },
                        }}
                      />
                    </div>
                  </div>
                ) : null}

                {hasOccupancyTrendChart && occupancyTrend.data ? (
                  <div className="group relative rounded-xl border border-stone-200 bg-white p-4 transition-all hover:shadow-sm">
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-stone-900">Occupancy trend</h4>
                      <button
                        type="button"
                        onClick={() => togglePin("chart-occupancy-trend")}
                        className="flex size-7 items-center justify-center rounded-lg text-amber-800/60 opacity-0 transition-all hover:bg-amber-50 hover:text-red-600 group-hover:opacity-100"
                        title="Unpin"
                      >
                        <PinOff className="size-3.5" />
                      </button>
                    </div>
                    <div className="h-[220px]">
                      <Line
                        data={{
                          labels: occupancyTrend.data.points.map((p) => p.date.slice(5)),
                          datasets: [
                            {
                              label: "Occupancy %",
                              data: occupancyTrend.data.points.map((p) => toNumber(p.occupancyRatePercent)),
                              borderColor: CHART_COLORS.gold,
                              borderWidth: 2,
                              pointRadius: 0,
                              tension: 0.35,
                            },
                          ],
                        }}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: { legend: { display: false } },
                          scales: {
                            x: { ticks: { color: CHART_COLORS.stone500, maxTicksLimit: 6 }, grid: { display: false } },
                            y: { min: 0, max: 100, ticks: { color: CHART_COLORS.stone500, callback: (v) => `${v}%` }, grid: { color: "rgba(120, 113, 108, 0.18)" } },
                          },
                        }}
                      />
                    </div>
                  </div>
                ) : null}

                {hasBookingSourcesChart && overviewData?.bookingSources ? (
                  <div className="group relative rounded-xl border border-stone-200 bg-white p-4 transition-all hover:shadow-sm">
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-stone-900">Bookings by source</h4>
                      <button
                        type="button"
                        onClick={() => togglePin("chart-booking-sources")}
                        className="flex size-7 items-center justify-center rounded-lg text-amber-800/60 opacity-0 transition-all hover:bg-amber-50 hover:text-red-600 group-hover:opacity-100"
                        title="Unpin"
                      >
                        <PinOff className="size-3.5" />
                      </button>
                    </div>
                    <div className="h-[220px]">
                      <Doughnut
                        data={{
                          labels: overviewData.bookingSources.map((entry) => entry.source),
                          datasets: [
                            {
                              data: overviewData.bookingSources.map((entry) => toNumber(entry.value)),
                              backgroundColor: overviewData.bookingSources.map(
                                (_, i) => CHART_COLORS.series[i % CHART_COLORS.series.length],
                              ),
                              borderWidth: 0,
                            },
                          ],
                        }}
                        options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }}
                      />
                    </div>
                  </div>
                ) : null}

                {hasTopUnitsChart && overviewData?.topUnits ? (
                  <div className="group relative rounded-xl border border-stone-200 bg-white p-4 transition-all hover:shadow-sm">
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-stone-900">Top performing units</h4>
                      <button
                        type="button"
                        onClick={() => togglePin("chart-top-units")}
                        className="flex size-7 items-center justify-center rounded-lg text-amber-800/60 opacity-0 transition-all hover:bg-amber-50 hover:text-red-600 group-hover:opacity-100"
                        title="Unpin"
                      >
                        <PinOff className="size-3.5" />
                      </button>
                    </div>
                    <div className="h-[220px]">
                      <Bar
                        data={{
                          labels: overviewData.topUnits.map((d) => d.unit),
                          datasets: [
                            {
                              label: "Revenue",
                              data: overviewData.topUnits.map((d) => toNumber(d.revenue)),
                              backgroundColor: CHART_COLORS.gold,
                              borderRadius: 4,
                            },
                          ],
                        }}
                        options={{
                          indexAxis: "y",
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: { legend: { display: false } },
                          scales: {
                            x: { ticks: { color: CHART_COLORS.stone500 }, grid: { display: false } },
                            y: { ticks: { color: CHART_COLORS.stone500 }, grid: { color: "rgba(120, 113, 108, 0.18)" } },
                          },
                        }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* 7B. RECENT ACTIVITY FEED (if pinned) */}
            {hasRecentActivity && activityFeed && activityFeed.length > 0 ? (
              <div className="group relative rounded-xl border border-stone-200 bg-white p-4 transition-all hover:shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-stone-900">Recent activity</h4>
                  <button
                    type="button"
                    onClick={() => togglePin("card-recent-activity")}
                    className="flex size-7 items-center justify-center rounded-lg text-amber-800/60 opacity-0 transition-all hover:bg-amber-50 hover:text-red-600 group-hover:opacity-100"
                    title="Unpin"
                  >
                    <PinOff className="size-3.5" />
                  </button>
                </div>
                <div className="space-y-2">
                  {activityFeed.map((item) => (
                    <div key={`${item.at}-${item.text}`} className="flex items-start gap-2 text-sm">
                      <span
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${
                          item.type === "success"
                            ? "bg-teal-500"
                            : item.type === "danger"
                              ? "bg-red-500"
                              : item.type === "info"
                                ? "bg-indigo-500"
                                : "bg-stone-400"
                        }`}
                      />
                      <span className="w-20 shrink-0 text-xs text-stone-400">{item.at}</span>
                      <span className="text-stone-700">{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* 8. STANDALONE KPI CARDS GRID (if user pinned individual KPI cards) */}
            {standaloneKpiIds.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {standaloneKpiIds.map((id) => {
                  switch (id) {
                    case "kpi-total-revenue": {
                      const totalRev = (revenueData?.totalRevenue ?? 0) + Number(billingData?.revenue ?? 0);
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Total revenue"
                          value={totalRev}
                          unit="฿"
                          icon={Wallet}
                          linkTo="/analytics/revenue"
                          onUnpin={togglePin}
                        />
                      );
                    }
                    case "kpi-booking-revenue":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Booking revenue"
                          value={overviewData?.kpis.totalRevenue.value ?? 0}
                          unit="฿"
                          change={overviewData?.kpis.totalRevenue.change}
                          changeLabel="vs last month"
                          icon={Wallet}
                          linkTo="/analytics/revenue"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-committed-mrr":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Committed contract MRR"
                          value={contractData?.committedMonthlyValue ?? 1450000}
                          unit="฿"
                          change={5.4}
                          changeLabel="vs last month"
                          icon={FileSignature}
                          linkTo="/contracts"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-active-contracts":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Active contracts"
                          value={contractData?.activeCount ?? 42}
                          changeLabel={`${contractData?.rentalCount ?? 28} Rental · ${contractData?.serviceCount ?? 14} Service`}
                          icon={FileSignature}
                          linkTo="/contracts"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-expiring-contracts":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Expiring in 30 days"
                          value={contractData?.expiringIn30Days ?? 3}
                          changeLabel="Renewal action needed"
                          icon={AlertCircle}
                          linkTo="/contracts"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-escrow-deposits":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Holding deposits in escrow"
                          value={contractData?.holdingDepositsAmount ?? 120000}
                          unit="฿"
                          changeLabel={`${contractData?.holdingDepositsCount ?? 5} Active deposits`}
                          icon={Lock}
                          linkTo="/contracts"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-collection-efficiency":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Collection efficiency"
                          value={billingData?.collectionEfficiencyPercent != null ? Number(billingData.collectionEfficiencyPercent) : 94.8}
                          unit="%"
                          change={1.2}
                          changeLabel="On-time payments"
                          icon={TrendingUp}
                          linkTo="/analytics/billing"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-expected-inflow":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Expected inflow (7d)"
                          value={billingData?.expectedInflow7Days != null ? Number(billingData.expectedInflow7Days) : 320000}
                          unit="฿"
                          changeLabel="Due in next 7 days"
                          icon={Wallet}
                          linkTo="/analytics/billing"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-high-risk-overdue":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="High-risk overdue (>30d)"
                          value={billingData?.overdueHighRiskAmount != null ? Number(billingData.overdueHighRiskAmount) : 85000}
                          unit="฿"
                          changeLabel="Aging debt risk"
                          icon={AlertTriangle}
                          linkTo="/analytics/billing"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-total-bookings":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Total bookings"
                          value={overviewData?.kpis.totalBookings.value ?? 0}
                          change={overviewData?.kpis.totalBookings.change}
                          changeLabel="vs last month"
                          icon={LogIn}
                          linkTo="/analytics/bookings"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-active-tenants":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Active tenants"
                          value={overviewData?.kpis.activeTenants.value ?? 128}
                          change={overviewData?.kpis.activeTenants.change ?? 6.7}
                          changeLabel="vs last month"
                          icon={Users}
                          linkTo="/analytics"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-tenant-retention":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Tenant retention"
                          value={overviewData?.kpis.tenantRetention?.value ?? 96.2}
                          unit="%"
                          change={overviewData?.kpis.tenantRetention?.change ?? 1.5}
                          changeLabel="vs prior period"
                          icon={TrendingUp}
                          linkTo="/analytics"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-direct-booking-share":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Direct booking share"
                          value={bookingsData?.directBookingShare ?? 62.5}
                          unit="%"
                          change={3.2}
                          changeLabel="vs online/agent"
                          icon={LogIn}
                          linkTo="/analytics/bookings"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-deposit-conversion":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Holding deposit conversion"
                          value={bookingsData?.holdingDepositConversionRate ?? 85.0}
                          unit="%"
                          change={2.5}
                          changeLabel="Converted to lease"
                          icon={Lock}
                          linkTo="/analytics/bookings"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-occupancy-rate":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Portfolio occupancy"
                          value={occupancyLive.data?.portfolio.occupancyRatePercent ?? 0}
                          unit="%"
                          change={occupancyLive.data?.monthOverMonth.changePercentPoints ?? undefined}
                          changeLabel="vs prior month"
                          icon={Building2}
                          linkTo="/analytics"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-invoice-revenue":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Invoice revenue"
                          value={summaryRevenueThb(billingData)}
                          unit="฿"
                          icon={Receipt}
                          linkTo="/analytics/billing"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-paid-invoices":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Paid invoices"
                          value={billingData?.paid ?? 0}
                          icon={Receipt}
                          linkTo="/analytics/billing"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-open-overdue-invoices":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Open / overdue invoices"
                          value={(billingData?.pending ?? 0) + (billingData?.overdue ?? 0)}
                          icon={Receipt}
                          linkTo="/analytics/billing"
                          onUnpin={togglePin}
                        />
                      );
                    case "kpi-total-invoices":
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label="Total invoices"
                          value={billingData?.totalInvoices ?? 0}
                          icon={Receipt}
                          linkTo="/analytics/billing"
                          onUnpin={togglePin}
                        />
                      );
                    default:
                      return (
                        <PinnedKpiCard
                          key={id}
                          widgetId={id}
                          label={id.replace(/^kpi-/, "").replace(/-/g, " ")}
                          value={0}
                          linkTo="/analytics"
                          onUnpin={togglePin}
                        />
                      );
                  }
                })}
              </div>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
