import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";

const tabs = [
  { to: "/bookings", label: "Reservations", end: true },
  { to: "/bookings/customer-bookings", label: "Bookings" },
  { to: "/bookings/rates", label: "Rates" },
  { to: "/bookings/blackouts", label: "Blackout dates" },
  { to: "/bookings/facilities", label: "Facilities" },
];

export function BookingShell({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-sm text-stone-500">Bookings</p>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Bookings & Reservations</h1>
      </div>
      <div className="border-b border-stone-200">
        <div className="flex flex-wrap items-end gap-6">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                `pb-3 text-sm font-medium transition-colors ${
                  isActive
                    ? "border-b-2 border-[#E7AE59] text-stone-900"
                    : "text-stone-400 hover:text-stone-600"
                }`
              }
            >
              {t.label}
            </NavLink>
          ))}
        </div>
      </div>
      {children}
    </div>
  );
}
