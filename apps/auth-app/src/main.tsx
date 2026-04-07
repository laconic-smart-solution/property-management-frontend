import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@auth-app/index.css";
import { App } from "@auth-app/App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
