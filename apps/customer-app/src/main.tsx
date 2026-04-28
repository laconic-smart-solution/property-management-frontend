import "@customer-app/shared/api/register-customer-org-interceptors";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@customer-app/index.css";
import { App } from "@customer-app/App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
