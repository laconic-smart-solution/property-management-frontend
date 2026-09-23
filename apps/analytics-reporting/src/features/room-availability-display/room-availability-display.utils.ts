import type { UnitStatus } from "@property-management/features/floor-plan/floor-plan.types";
import type { FloorPlanRoom } from "./floor-plan-rooms";

export type RoomDrawerTab = "info" | "bookings" | "contract" | "user" | "payment" | "maintenance";

export const ROOM_DRAWER_TAB_LABEL: Record<RoomDrawerTab, string> = {
  info: "Info",
  bookings: "Bookings",
  contract: "Contract",
  user: "User",
  payment: "Payment",
  maintenance: "Maintenance",
};

export function todayIso(): string {
  const d = new Date();
  return toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
}

export function pad2(value: number) {
  return String(value).padStart(2, "0");
}

export function toIsoDate(year: number, monthIndex: number, day: number) {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function monthGrid(year: number, month: number) {
  const firstWeekday = new Date(year, month, 1).getDay();
  const lastDay = daysInMonth(year, month);
  const daysInPrev = daysInMonth(year, month - 1);
  const cells: { day: number; inMonth: boolean }[] = [];

  for (let i = firstWeekday - 1; i >= 0; i -= 1) {
    cells.push({ day: daysInPrev - i, inMonth: false });
  }
  for (let day = 1; day <= lastDay; day += 1) {
    cells.push({ day, inMonth: true });
  }
  let nextDay = 1;
  while (cells.length < 42) {
    cells.push({ day: nextDay, inMonth: false });
    nextDay += 1;
  }
  return cells;
}

export function unitDisplayName(unit: FloorPlanRoom) {
  return unit.name || unit.code || (unit.unitId != null ? `Unit #${unit.unitId}` : "Room");
}

export function tabsForRoom(unit: FloorPlanRoom): RoomDrawerTab[] {
  const tabs: RoomDrawerTab[] = ["info"];
  if (unit.status === "MAINTENANCE") tabs.push("maintenance");
  if (unit.bookable) tabs.push("bookings");
  if (unit.rentable || unit.status === "OCCUPIED") {
    tabs.push("contract");
    tabs.push("user");
  }
  if (unit.bookable || unit.rentable || unit.status === "MAINTENANCE") {
    tabs.push("payment");
  }
  return tabs;
}

export const FLOOR_PLAN_STATUS_ORDER: UnitStatus[] = [
  "AVAILABLE",
  "OCCUPIED",
  "MAINTENANCE",
  "ON_HOLD",
];
