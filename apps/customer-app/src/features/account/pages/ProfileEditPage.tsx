import { Button } from "@repo/ui";
import { MOCK_USER } from "@customer-app/shared/mock";

export function ProfileEditPage() {
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div className="flex justify-center">
        <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-muted text-lg font-semibold">
          {MOCK_USER.initials}
          <button
            type="button"
            className="absolute inset-0 flex items-end justify-center rounded-full bg-black/40 pb-2 text-xs text-white opacity-0 transition-opacity hover:opacity-100"
          >
            Change photo
          </button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="text-muted-foreground">First name</span>
          <input
            className="mt-1 w-full rounded-lg border border-border px-3 py-2"
            defaultValue={MOCK_USER.firstName}
          />
        </label>
        <label className="text-sm">
          <span className="text-muted-foreground">Last name</span>
          <input
            className="mt-1 w-full rounded-lg border border-border px-3 py-2"
            defaultValue={MOCK_USER.lastName}
          />
        </label>
      </div>
      <label className="block text-sm">
        <span className="text-muted-foreground">Email</span>
        <input
          className="mt-1 w-full rounded-lg border border-border bg-muted px-3 py-2"
          defaultValue={MOCK_USER.email}
          disabled
        />
      </label>
      <label className="block text-sm">
        <span className="text-muted-foreground">Phone</span>
        <input className="mt-1 w-full rounded-lg border border-border px-3 py-2" placeholder="+66 …" />
      </label>
      <Button className="w-full">Save changes</Button>
    </div>
  );
}
