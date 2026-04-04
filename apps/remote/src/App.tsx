import React from "react";
import { normalizeText } from "@repo/utils";

export default function RemoteApp() {
  const line = normalizeText("  hello   from   @repo/utils  ");

  return (
    <section
      style={{
        border: "2px solid #2563eb",
        borderRadius: 8,
        padding: 16,
        background: "#eff6ff",
      }}
    >
      <h2 style={{ marginTop: 0 }}>Remote micro-frontend</h2>
      <p style={{ marginBottom: 0 }}>
        {line}. This module is exposed via Module Federation and can run
        standalone or inside the shell.
      </p>
    </section>
  );
}
