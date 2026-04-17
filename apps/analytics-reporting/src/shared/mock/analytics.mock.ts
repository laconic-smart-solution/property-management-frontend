import { clamp } from "../lib/analytics-formatters";

function randomWalk(base: number, spread: number, index: number, wave = 5) {
  return Math.round(base + Math.sin(index / wave) * spread + Math.random() * spread * 0.8);
}

export const projects = [
  { id: 1, name: "Sukhumvit Hub" },
  { id: 2, name: "Silom Commons" },
  { id: 3, name: "Ari Space" },
];

export const overviewKpis = {
  totalRevenue: { value: 1_247_500, change: 12.4, sparkline: Array.from({ length: 30 }, (_, i) => randomWalk(38_000, 7_000, i, 4)) },
  totalBookings: { value: 342, change: 18.1, sparkline: Array.from({ length: 30 }, (_, i) => clamp(randomWalk(12, 5, i, 3), 2, 25)) },
  activeTenants: { value: 189, change: 0, sparkline: Array.from({ length: 30 }, (_, i) => clamp(randomWalk(188, 3, i, 7), 170, 210)) },
};

export const revenueData = Array.from({ length: 30 }, (_, i) => {
  const date = new Date();
  date.setDate(date.getDate() - (29 - i));
  return {
    date: date.toISOString().split("T")[0]!,
    revenue: randomWalk(38_000, 10_000, i),
    previousRevenue: randomWalk(33_000, 8_000, i),
    bookings: clamp(randomWalk(14, 8, i, 3), 2, 40),
  };
});

export const bookingSourceData = [
  { source: "Direct", value: 145 },
  { source: "Online", value: 122 },
  { source: "Agent", value: 75 },
];

export const topUnitsData = [
  { unit: "Meeting Alpha", revenue: 245_000 },
  { unit: "Private Suite A", revenue: 198_000 },
  { unit: "Event Hall", revenue: 175_000 },
  { unit: "Hot Desk Zone A", revenue: 142_000 },
  { unit: "Phone Booth 1", revenue: 38_000 },
];

export const todayOps = {
  checkInsToday: 12,
  checkInsPending: 3,
  checkOutsToday: 8,
  checkOutsPending: 2,
  inHouseGuests: 47,
  pendingBookings: 5,
  openTickets: 11,
  overduePayments: 3,
};

export const activityFeed = [
  { type: "success", at: "Just now", text: "Booking BK-2026-0125 confirmed for Meeting Room Alpha" },
  { type: "info", at: "12 min ago", text: "Payment received: ฿8,500 from Narin S." },
  { type: "neutral", at: "1 hour ago", text: "Maintenance ticket #MR-0042 marked as completed" },
  { type: "success", at: "2 hours ago", text: "New tenant Pimchanok T. signed lease for Desk B2-04" },
  { type: "danger", at: "3 hours ago", text: "Booking BK-2026-0124 cancelled" },
];

export const bookingVolumeData = [
  { label: "Mon", value: 14 },
  { label: "Tue", value: 18 },
  { label: "Wed", value: 16 },
  { label: "Thu", value: 21 },
  { label: "Fri", value: 25 },
  { label: "Sat", value: 20 },
  { label: "Sun", value: 13 },
];

export const topCustomers = [
  { name: "Narin S.", bookings: 12, spent: "฿45,200", last: "2 days ago" },
  { name: "Alex Wong", bookings: 8, spent: "฿32,500", last: "1 week ago" },
  { name: "Pimchanok T.", bookings: 7, spent: "฿29,800", last: "4 days ago" },
];

export const revenueByProjectData = [
  { project: "Sukhumvit", value: 520_000 },
  { project: "Silom", value: 410_000 },
  { project: "Ari", value: 317_500 },
];

export const revenueScatterData = [
  { x: 14, y: 24_000 },
  { x: 22, y: 33_000 },
  { x: 30, y: 51_000 },
  { x: 42, y: 62_000 },
  { x: 18, y: 28_000 },
];

export const outstandingPaymentBuckets = [
  { label: "Current", value: 46_000 },
  { label: "30 days", value: 22_000 },
  { label: "60 days", value: 11_000 },
  { label: "90+ days", value: 6_000 },
];

export const reportTemplates = [
  { id: "revenue-summary", name: "Revenue summary", description: "Monthly revenue breakdown by project, unit type and source." },
  { id: "booking-history", name: "Booking history", description: "All bookings in selected period with full details." },
  { id: "tenant-statement", name: "Tenant statement", description: "Per-tenant billing summary for a specific period." },
  { id: "maintenance-summary", name: "Maintenance summary", description: "Maintenance tickets with response and resolution times." },
  { id: "tax-report", name: "Tax report", description: "Revenue with applicable tax split by category." },
  { id: "cancellation-analysis", name: "Cancellation analysis", description: "Cancelled bookings with reasons and amounts." },
  { id: "year-end-summary", name: "Year-end summary", description: "Annual operational and financial overview." },
];

export const recentReports = [
  { name: "Revenue Summary - March 2026", by: "John D.", at: "2 days ago" },
  { name: "Booking History - Week 14", by: "Admin", at: "1 week ago" },
];
