import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@repo/ui";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { toCustomerUserView } from "@customer-app/shared/lib/customer-user";
import { useMyProfile } from "@customer-app/shared/queries/customer-account.query";
import { ChangeCredentialsDialog } from "@customer-app/features/account/components/ChangeCredentialsDialog";

export function ProfileEditPage() {
  const session = useAuthSession();
  const user = toCustomerUserView(session);
  const profileQuery = useMyProfile();
  const [credentialsOpen, setCredentialsOpen] = useState(false);

  const email = profileQuery.data?.email ?? (user.email === "—" ? "" : user.email);
  const username = profileQuery.data?.username ?? "";

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="flex justify-center">
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.fullName}
            className="h-28 w-28 rounded-full object-cover"
          />
        ) : (
          <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-muted text-lg font-semibold">
            {user.initials}
            <button
              type="button"
              className="absolute inset-0 flex items-end justify-center rounded-full bg-black/40 pb-2 text-xs text-white opacity-0 transition-opacity hover:opacity-100"
            >
              Change photo
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="text-muted-foreground">First name</span>
          <input
            className="mt-1 w-full rounded-lg border border-border px-3 py-2"
            defaultValue={user.firstName}
          />
        </label>
        <label className="text-sm">
          <span className="text-muted-foreground">Last name</span>
          <input
            className="mt-1 w-full rounded-lg border border-border px-3 py-2"
            defaultValue={user.lastName}
          />
        </label>
      </div>

      <label className="block text-sm">
        <span className="text-muted-foreground">Phone</span>
        <input
          className="mt-1 w-full rounded-lg border border-border px-3 py-2"
          defaultValue={user.phone === "—" ? "" : user.phone}
          placeholder="+66 …"
        />
      </label>

      <Button className="w-full">Save changes</Button>

      <section
        aria-labelledby="account-credentials-heading"
        className="space-y-3 rounded-xl border border-border p-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="account-credentials-heading"
              className="text-sm font-semibold text-foreground"
            >
              Login &amp; account
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Your sign-in email and username.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            onClick={() => setCredentialsOpen(true)}
          >
            <Pencil className="size-4" />
            Change
          </Button>
        </div>

        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Email</dt>
            <dd className="mt-0.5 truncate text-sm text-foreground">
              {email || "—"}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Username</dt>
            <dd className="mt-0.5 truncate text-sm text-foreground">
              {username || "—"}
            </dd>
          </div>
        </dl>
      </section>

      <ChangeCredentialsDialog
        open={credentialsOpen}
        onOpenChange={setCredentialsOpen}
        currentEmail={email}
        currentUsername={username}
      />
    </div>
  );
}
