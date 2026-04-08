import type {
  Blackout,
  FacilityReservation,
  Guest,
  Rate,
  Reservation,
  ReservationSource,
  ReservationStatus,
} from "../types/booking";

const statuses: ReservationStatus[] = [
  "PENDING",
  "CONFIRMED",
  "CHECKED_IN",
  "CHECKED_OUT",
  "CANCELLED",
  "NO_SHOW",
];
const sources: ReservationSource[] = ["DIRECT", "ONLINE", "AGENT"];
const units = ["Meeting Room Alpha (3B-01)", "Private Office A1", "Event Hall Orchid", "Desk Zone D2"];
const guests = ["Narin S.", "Pimchanok T.", "Alex Wong", "Arisa K.", "Daniel Lee", "Kanya P."];

export const reservationsMock: Reservation[] = Array.from({ length: 28 }, (_, i) => {
  const day = (i % 28) + 1;
  return {
    id: `res-${i + 1}`,
    unit_id: `unit-${(i % 8) + 1}`,
    customer_id: `cus-${(i % 12) + 1}`,
    reservation_code: `BK-2026-${String(i + 1).padStart(4, "0")}`,
    check_in_date: `2026-04-${String(day).padStart(2, "0")}`,
    check_out_date: `2026-04-${String(Math.min(day + ((i % 3) + 1), 30)).padStart(2, "0")}`,
    guest_count: (i % 4) + 1,
    total_amount: 500 + (i % 14) * 1750,
    special_requests: i % 3 === 0 ? "Need projector and extra chairs" : "",
    source: sources[i % sources.length]!,
    created_at: `2026-03-${String((i % 26) + 1).padStart(2, "0")}T10:30:00Z`,
    status: statuses[i % statuses.length]!,
    guest_name: guests[i % guests.length]!,
    unit_name: units[i % units.length]!,
  };
});

export const ratesMock: Rate[] = Array.from({ length: 16 }, (_, i) => ({
  id: `rate-${i + 1}`,
  unit_id: `unit-${(i % 8) + 1}`,
  unit_name: units[i % units.length]!,
  rate_name: ["Standard", "Weekend", "Premium", "Promo"][i % 4] + ` ${i + 1}`,
  rate_type: (["DAILY", "WEEKLY", "MONTHLY"] as const)[i % 3]!,
  amount: [150, 3500, 22000][i % 3]! + i * 120,
  effective_from: `2026-0${(i % 6) + 1}-01`,
  effective_to: `2026-1${(i % 3) + 1}-28`,
  status: i % 4 === 0 ? "INACTIVE" : "ACTIVE",
}));

export const blackoutsMock: Blackout[] = [
  { id: "blk-1", unit_id: "unit-1", unit_name: units[0]!, start_date: "2026-04-12", end_date: "2026-04-14", reason: "Building maintenance", created_by: "Admin Nicha" },
  { id: "blk-2", unit_id: "unit-2", unit_name: units[1]!, start_date: "2026-04-16", end_date: "2026-04-18", reason: "Holiday closure", created_by: "Admin Korn" },
  { id: "blk-3", unit_id: "unit-3", unit_name: units[2]!, start_date: "2026-04-20", end_date: "2026-04-25", reason: "Private event", created_by: "Admin Mint" },
  { id: "blk-4", unit_id: "unit-4", unit_name: units[3]!, start_date: "2026-04-08", end_date: "2026-04-09", reason: "Renovation", created_by: "Admin Leo" },
  { id: "blk-5", unit_id: "unit-1", unit_name: units[0]!, start_date: "2026-04-27", end_date: "2026-04-30", reason: "Staff training", created_by: "Admin Ice" },
];

export const facilityReservationsMock: FacilityReservation[] = Array.from({ length: 10 }, (_, i) => ({
  id: `fac-${i + 1}`,
  facility_id: `facility-${(i % 4) + 1}`,
  facility_name: ["Gym", "Parking", "Pool", "Meeting Room"][i % 4]!,
  reserved_by: guests[i % guests.length]!,
  reservation_date: `2026-04-${String((i % 27) + 1).padStart(2, "0")}`,
  start_time: `${String(8 + (i % 8)).padStart(2, "0")}:00`,
  end_time: `${String(9 + (i % 8)).padStart(2, "0")}:30`,
  purpose: ["Team meeting", "Client presentation", "Birthday party", "Yoga session", "Car parking"][i % 5]!,
  status: (["PENDING", "APPROVED", "REJECTED", "CANCELLED"] as const)[i % 4]!,
}));

export const guestsMock: Guest[] = reservationsMock.flatMap((r, i) => [
  {
    id: `gst-${i + 1}-1`,
    reservation_id: r.id,
    first_name: r.guest_name.split(" ")[0] ?? "Guest",
    last_name: r.guest_name.split(" ")[1] ?? "Primary",
    id_type: i % 2 ? "PASSPORT" : "NATIONAL_ID",
    id_number: `A${100000 + i}`,
    is_primary: true,
  },
  {
    id: `gst-${i + 1}-2`,
    reservation_id: r.id,
    first_name: "Companion",
    last_name: `${i + 1}`,
    id_type: i % 2 ? "NATIONAL_ID" : "PASSPORT",
    id_number: `B${200000 + i}`,
    is_primary: false,
  },
]);
