import type { ReactNode } from "react";

export function BookingShell({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-sm text-stone-500">Bookings</p>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Bookings</h1>
      </div>
      {children}
    </div>
  );
}
