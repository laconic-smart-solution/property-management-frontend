import { Button } from "@repo/ui";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { toCustomerUserView } from "@customer-app/shared/lib/customer-user";

export function ProfileEditPage() {
  const session = useAuthSession();
  const user = toCustomerUserView(session);

  return (
    <div className="mx-auto max-w-lg space-y-4">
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
        <span className="text-muted-foreground">Email</span>
        <input
          className="mt-1 w-full rounded-lg border border-border bg-muted px-3 py-2"
          defaultValue={user.email}
          disabled
        />
      </label>
      <label className="block text-sm">
        <span className="text-muted-foreground">Phone</span>
        <input
          className="mt-1 w-full rounded-lg border border-border px-3 py-2"
          defaultValue={user.phone === "—" ? "" : user.phone}
          placeholder="+66 …"
        />
      </label>
      <Button className="w-full">Save changes</Button>
    </div>
  );
}
