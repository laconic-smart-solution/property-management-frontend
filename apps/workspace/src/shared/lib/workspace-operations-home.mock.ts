export type OperationsBookingTab = "upcoming" | "in-progress" | "completed";
export type OperationsInvoiceTab = "overdue" | "unpaid" | "paid";

export type OperationsKpiTone = "chart-1" | "chart-2" | "chart-3" | "chart-4";

export type OperationsKpi = {
  id: string;
  label: string;
  value: string;
  period: string;
  trendPct: string;
  trend: "up" | "down";
  tone: OperationsKpiTone;
};

export type OperationsDayEventKind = "check-in" | "check-out" | "stay" | "payment";

export type OperationsDayEvent = {
  id: string;
  /** ISO date `YYYY-MM-DD`. */
  date: string;
  time: string;
  title: string;
  guest?: string;
  room?: string;
  status?: string;
  kind: OperationsDayEventKind;
};

export type OperationsAlert = {
  id: string;
  text: string;
};

export type OperationsBookingRow = {
  id: string;
  guest: string;
  checkIn: string;
  checkOut: string;
  status: string;
  tab: OperationsBookingTab;
};

export type OperationsCalendarBooking = {
  id: string;
  guest: string;
  room: string;
  checkInDate: string;
  checkOutDate: string;
  checkInTime: string;
  checkOutTime: string;
  status: string;
  customerId: string;
};

export type OperationsInvoiceRow = {
  id: string;
  number: string;
  linkedTo: string;
  amount: string;
  due: string;
  tab: OperationsInvoiceTab;
};

export type OperationsSparkSeries = {
  id: string;
  label: string;
  values: number[];
};

export type OperationsHomeMock = {
  quickActions: { id: string; label: string }[];
  calendar: {
    weekdayLabels: string[];
    selectedDay: number;
    year: number;
    month: number;
  };
  kpis: OperationsKpi[];
  dayEvents: OperationsDayEvent[];
  calendarBookings: OperationsCalendarBooking[];
  alerts: OperationsAlert[];
  bookings: OperationsBookingRow[];
  invoices: OperationsInvoiceRow[];
  contracts: {
    rentalCount: number;
    serviceCount: number;
    expiringSoonCount: number;
  };
  analytics: OperationsSparkSeries[];
};

export const OPERATIONS_HOME_MOCK: OperationsHomeMock = {
  quickActions: [
    { id: "booking", label: "+ Booking" },
    { id: "contract", label: "+ Contract" },
    { id: "invoice", label: "+ Invoice" },
    { id: "payment", label: "+ Payment" },
  ],
  calendar: {
    weekdayLabels: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    selectedDay: 8,
    year: 2026,
    month: 8,
  },
  kpis: [
    {
      id: "active-bookings",
      label: "Bookings",
      value: "24",
      period: "Last 7 days",
      trendPct: "2.1%",
      trend: "up",
      tone: "chart-1",
    },
    {
      id: "active-contracts",
      label: "Contracts",
      value: "17",
      period: "Last 7 days",
      trendPct: "2.1%",
      trend: "down",
      tone: "chart-2",
    },
    {
      id: "unpaid-invoices",
      label: "Invoices",
      value: "9",
      period: "Last 7 days",
      trendPct: "2.1%",
      trend: "down",
      tone: "chart-3",
    },
    {
      id: "revenue-mtd",
      label: "Revenue",
      value: "฿482k",
      period: "Last 7 days",
      trendPct: "2.1%",
      trend: "up",
      tone: "chart-4",
    },
  ],
  dayEvents: [
    {
      id: "e-sep7-in",
      date: "2026-09-07",
      time: "9:00",
      title: "Check-in",
      guest: "R. Phong",
      room: "204",
      status: "Confirmed",
      kind: "check-in",
    },
    {
      id: "e-sep7-pay",
      date: "2026-09-07",
      time: "13:00",
      title: "Payment due #1082",
      guest: "R. Phong",
      status: "Due today",
      kind: "payment",
    },
    {
      id: "e-sep8-in",
      date: "2026-09-08",
      time: "14:00",
      title: "Check-in",
      guest: "S. Chaiyaporn",
      room: "312",
      status: "Confirmed",
      kind: "check-in",
    },
    {
      id: "e-sep9-in",
      date: "2026-09-09",
      time: "15:00",
      title: "Check-in",
      guest: "K. Htet Aung",
      room: "118",
      status: "Pending",
      kind: "check-in",
    },
    {
      id: "e-sep9-out",
      date: "2026-09-09",
      time: "11:00",
      title: "Check-out",
      guest: "M. Srisawat",
      room: "205",
      status: "Checked in",
      kind: "check-out",
    },
    {
      id: "e-sep10-in",
      date: "2026-09-10",
      time: "16:00",
      title: "Check-in",
      guest: "P. Wanaporn",
      room: "401",
      status: "Confirmed",
      kind: "check-in",
    },
    {
      id: "e-sep12-out",
      date: "2026-09-12",
      time: "11:00",
      title: "Check-out",
      guest: "S. Chaiyaporn",
      room: "312",
      status: "Confirmed",
      kind: "check-out",
    },
    {
      id: "e-sep16-in",
      date: "2026-09-16",
      time: "10:00",
      title: "Check-in",
      guest: "T. Nakamura",
      room: "220",
      status: "Confirmed",
      kind: "check-in",
    },
    {
      id: "e-sep20-pay",
      date: "2026-09-20",
      time: "09:00",
      title: "Payment due #1079",
      guest: "Contract #C-091",
      status: "Unpaid",
      kind: "payment",
    },
    {
      id: "e-oct3-in",
      date: "2026-10-03",
      time: "13:00",
      title: "Check-in",
      guest: "L. Okada",
      room: "108",
      status: "Confirmed",
      kind: "check-in",
    },
  ],
  calendarBookings: [
    {
      id: "cb-1",
      guest: "R. Phong",
      room: "204",
      checkInDate: "2026-09-07",
      checkOutDate: "2026-09-11",
      checkInTime: "14:00",
      checkOutTime: "11:00",
      status: "Checked in",
      customerId: "cust-1",
    },
    {
      id: "cb-2",
      guest: "S. Chaiyaporn",
      room: "312",
      checkInDate: "2026-09-08",
      checkOutDate: "2026-09-12",
      checkInTime: "14:00",
      checkOutTime: "11:00",
      status: "Confirmed",
      customerId: "cust-2",
    },
    {
      id: "cb-3",
      guest: "K. Htet Aung",
      room: "118",
      checkInDate: "2026-09-09",
      checkOutDate: "2026-09-15",
      checkInTime: "15:00",
      checkOutTime: "11:00",
      status: "Pending",
      customerId: "cust-3",
    },
    {
      id: "cb-4",
      guest: "M. Srisawat",
      room: "205",
      checkInDate: "2026-09-05",
      checkOutDate: "2026-09-09",
      checkInTime: "13:00",
      checkOutTime: "11:00",
      status: "Checked in",
      customerId: "cust-4",
    },
    {
      id: "cb-5",
      guest: "P. Wanaporn",
      room: "401",
      checkInDate: "2026-09-10",
      checkOutDate: "2026-09-11",
      checkInTime: "16:00",
      checkOutTime: "11:00",
      status: "Confirmed",
      customerId: "cust-1",
    },
    {
      id: "cb-6",
      guest: "A. Rahman",
      room: "109",
      checkInDate: "2026-09-08",
      checkOutDate: "2026-09-10",
      checkInTime: "10:00",
      checkOutTime: "11:00",
      status: "Confirmed",
      customerId: "cust-2",
    },
    {
      id: "cb-7",
      guest: "T. Nakamura",
      room: "220",
      checkInDate: "2026-09-16",
      checkOutDate: "2026-09-20",
      checkInTime: "10:00",
      checkOutTime: "11:00",
      status: "Confirmed",
      customerId: "cust-3",
    },
    {
      id: "cb-8",
      guest: "L. Okada",
      room: "108",
      checkInDate: "2026-10-03",
      checkOutDate: "2026-10-07",
      checkInTime: "13:00",
      checkOutTime: "11:00",
      status: "Confirmed",
      customerId: "cust-4",
    },
  ],
  alerts: [
    { id: "inv-1082", text: "Invoice #1082 due today" },
    { id: "bkg-204", text: "Booking #B-204 pending" },
    { id: "ctr-091", text: "Contract #C-091 expires in 5 days" },
  ],
  bookings: [
    {
      id: "b-1",
      guest: "S. Chaiyaporn",
      checkIn: "Sep 8",
      checkOut: "Sep 12",
      status: "Confirmed",
      tab: "upcoming",
    },
    {
      id: "b-2",
      guest: "K. Htet Aung",
      checkIn: "Sep 9",
      checkOut: "Sep 15",
      status: "Pending",
      tab: "upcoming",
    },
    {
      id: "b-3",
      guest: "P. Wanaporn",
      checkIn: "Sep 10",
      checkOut: "Sep 11",
      status: "Confirmed",
      tab: "upcoming",
    },
    {
      id: "b-4",
      guest: "M. Srisawat",
      checkIn: "Sep 5",
      checkOut: "Sep 9",
      status: "Checked in",
      tab: "in-progress",
    },
    {
      id: "b-5",
      guest: "A. Rahman",
      checkIn: "Sep 6",
      checkOut: "Sep 10",
      status: "In progress",
      tab: "in-progress",
    },
    {
      id: "b-6",
      guest: "L. Okada",
      checkIn: "Sep 1",
      checkOut: "Sep 4",
      status: "Completed",
      tab: "completed",
    },
    {
      id: "b-7",
      guest: "N. Vong",
      checkIn: "Aug 28",
      checkOut: "Sep 2",
      status: "Completed",
      tab: "completed",
    },
  ],
  invoices: [
    {
      id: "i-1082",
      number: "#1082",
      linkedTo: "Booking #B-198",
      amount: "฿4,200",
      due: "Today",
      tab: "overdue",
    },
    {
      id: "i-1079",
      number: "#1079",
      linkedTo: "Contract #C-091",
      amount: "฿18,000",
      due: "Sep 20",
      tab: "overdue",
    },
    {
      id: "i-1075",
      number: "#1075",
      linkedTo: "Booking #B-172",
      amount: "฿2,600",
      due: "Overdue",
      tab: "overdue",
    },
    {
      id: "i-1088",
      number: "#1088",
      linkedTo: "Booking #B-210",
      amount: "฿3,150",
      due: "Sep 14",
      tab: "unpaid",
    },
    {
      id: "i-1084",
      number: "#1084",
      linkedTo: "Contract #C-088",
      amount: "฿9,800",
      due: "Sep 18",
      tab: "unpaid",
    },
    {
      id: "i-1061",
      number: "#1061",
      linkedTo: "Booking #B-155",
      amount: "฿5,400",
      due: "Sep 1",
      tab: "paid",
    },
    {
      id: "i-1058",
      number: "#1058",
      linkedTo: "Contract #C-074",
      amount: "฿22,000",
      due: "Aug 28",
      tab: "paid",
    },
  ],
  contracts: {
    rentalCount: 11,
    serviceCount: 6,
    expiringSoonCount: 1,
  },
  analytics: [
    { id: "booking-volume", label: "Booking volume", values: [8, 14, 9, 18, 22, 16, 12] },
    { id: "revenue-trend", label: "Revenue trend", values: [12, 10, 15, 11, 19, 17, 14] },
  ],
};
