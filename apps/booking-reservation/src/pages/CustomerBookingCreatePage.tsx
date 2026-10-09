import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export function CustomerBookingCreatePage() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate("/bookings/customer-bookings", { replace: true });
  }, [navigate]);

  return null;
}
