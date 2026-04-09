import type { RouteObject } from "react-router-dom";
import { BookingModuleLayout } from "./layouts/BookingModuleLayout";
import { BlackoutManagementPage } from "./pages/BlackoutManagementPage";
import { CustomerBookingsPage } from "./pages/CustomerBookingsPage";
import { FacilityReservationsPage } from "./pages/FacilityReservationsPage";
import { RateManagementPage } from "./pages/RateManagementPage";
import { ReservationDetailPage } from "./pages/ReservationDetailPage";
import { ReservationListPage } from "./pages/ReservationListPage";

export const bookingReservationRoutes: RouteObject = {
  path: "bookings",
  element: <BookingModuleLayout />,
  children: [
    { index: true, element: <ReservationListPage /> },
    { path: "customer-bookings", element: <CustomerBookingsPage /> },
    { path: ":reservationId", element: <ReservationDetailPage /> },
    { path: "rates", element: <RateManagementPage /> },
    { path: "blackouts", element: <BlackoutManagementPage /> },
    { path: "facilities", element: <FacilityReservationsPage /> },
  ],
};
