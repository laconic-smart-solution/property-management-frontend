import React, { Suspense } from "react";
import { Button, Modal } from "@repo/ui";
import { useToggle } from "@repo/hooks";
import { normalizeText } from "@repo/utils";
import type { User } from "@repo/types";

const RemoteApp = React.lazy(() => import("remote/App"));

const demoUser: User = { id: "demo", name: "  Alex   Example  " };

export default function App() {
  const [modalOpen, toggleModal] = useToggle(false);
  const subtitle = normalizeText("  shared   packages  ");

  return (
    <div className="min-h-svh bg-background p-6 font-sans text-foreground">
      <h1 className="text-2xl font-semibold tracking-tight">Shell (host)</h1>
      <p className="mt-2 text-muted-foreground">
        {subtitle} — federated remote below.
      </p>
      <p className="mt-4">
        <Button type="button" variant="default" onClick={toggleModal}>
          Open modal (@repo/ui + shadcn)
        </Button>
      </p>
      <Modal
        open={modalOpen}
        title="Shared UI"
        onClose={toggleModal}
        user={{ ...demoUser, name: normalizeText(demoUser.name) }}
      >
        <p style={{ margin: 0 }}>From @repo/ui + @repo/types</p>
      </Modal>
      <Suspense fallback={<p>Loading remote…</p>}>
        <RemoteApp />
      </Suspense>
    </div>
  );
}
