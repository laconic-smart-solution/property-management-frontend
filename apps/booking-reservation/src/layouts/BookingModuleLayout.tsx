import { Outlet } from "react-router-dom";
import { BookingShell } from "../components/BookingShell";

export function BookingModuleLayout() {
  return (
    <BookingShell>
      <Outlet />
    </BookingShell>
  );
}
