import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@repo/ui";
import { useMyProfile } from "@customer-app/shared/queries/customer-account.query";
import type { CustomerUserView } from "@customer-app/shared/lib/customer-user";
import { ChangeCredentialsDialog } from "./ChangeCredentialsDialog";

export function AccountSecurityTab({ user }: { user: CustomerUserView }) {
  const profileQuery = useMyProfile();
  const [open, setOpen] = useState(false);

  const email = profileQuery.data?.email ?? (user.email === "—" ? "" : user.email);
  const username = profileQuery.data?.username ?? "";

  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">Sign-in details</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            The email and username you use to sign in.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0 gap-1.5"
          onClick={() => setOpen(true)}
        >
          <Pencil className="size-4" aria-hidden />
          Change
        </Button>
      </div>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-xs font-medium text-muted-foreground">Email</dt>
          <dd className="mt-1 truncate text-sm text-foreground">{email || "—"}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs font-medium text-muted-foreground">Username</dt>
          <dd className="mt-1 truncate text-sm text-foreground">{username || "—"}</dd>
        </div>
      </dl>

      <ChangeCredentialsDialog
        open={open}
        onOpenChange={setOpen}
        currentEmail={email}
        currentUsername={username}
      />
    </section>
  );
}
