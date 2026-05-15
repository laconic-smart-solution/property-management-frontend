import type { RouteObject } from "react-router-dom";
import { BookingModuleLayout } from "./layouts/BookingModuleLayout";
import { CustomerBookingCreatePage } from "./pages/CustomerBookingCreatePage";
import { CustomerBookingDetailPage } from "./pages/CustomerBookingDetailPage";
import { CustomerBookingEditPage } from "./pages/CustomerBookingEditPage";
import { CustomerBookingsPage } from "./pages/CustomerBookingsPage";

export const bookingReservationRoutes: RouteObject = {
  path: "bookings",
  element: <BookingModuleLayout />,
  children: [
    { index: true, element: <CustomerBookingsPage /> },
    { path: "customer-bookings", element: <CustomerBookingsPage /> },
    { path: "customer-bookings/new", element: <CustomerBookingCreatePage /> },
    { path: "customer-bookings/:bookingId/edit", element: <CustomerBookingEditPage /> },
    { path: "customer-bookings/:bookingId", element: <CustomerBookingDetailPage /> },
  ],
};
