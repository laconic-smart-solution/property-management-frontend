import { clearOrganizationIdCookie } from "@repo/auth-shared";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@customer-app/index.css";
import { App } from "@customer-app/App";

// Shared axios clients may still attach x-organization-id from this cookie; clear
// so the platform-wide customer app never sends a stale org header.
clearOrganizationIdCookie();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
