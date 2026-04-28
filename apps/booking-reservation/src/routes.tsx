import type { RouteObject } from "react-router-dom";
import { BookingModuleLayout } from "./layouts/BookingModuleLayout";
import { CustomerBookingDetailPage } from "./pages/CustomerBookingDetailPage";
import { CustomerBookingsPage } from "./pages/CustomerBookingsPage";

export const bookingReservationRoutes: RouteObject = {
  path: "bookings",
  element: <BookingModuleLayout />,
  children: [
    { index: true, element: <CustomerBookingsPage /> },
    { path: "customer-bookings", element: <CustomerBookingsPage /> },
    { path: "customer-bookings/:bookingId", element: <CustomerBookingDetailPage /> },
  ],
};
