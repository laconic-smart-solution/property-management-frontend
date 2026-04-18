import { Navigate } from "react-router-dom";

/** Customers have a single support thread with admin. Room id may come from env until the API exists. */
const DEFAULT_ROOM = import.meta.env.VITE_CUSTOMER_ADMIN_CHAT_ROOM_ID?.trim() || "support";

export function MessagesPage() {
  return <Navigate to={`/messages/${encodeURIComponent(DEFAULT_ROOM)}`} replace />;
}
