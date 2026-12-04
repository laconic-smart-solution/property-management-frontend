import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { appHref } from "@customer-app/shared/lib/app-href";
import type { CustomerUserView } from "@customer-app/shared/lib/customer-user";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 truncate rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-foreground">
        {value && value !== "—" ? value : "—"}
      </dd>
    </div>
  );
}

/** Personal details are read-only until a profile-update API is available. */
export function AccountInfoTab({ user }: { user: CustomerUserView }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
      <h2 className="text-base font-semibold text-foreground">Personal information</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        These details come from your sign-in account and can’t be edited here yet. To correct
        your name or phone number, message our team.
      </p>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label="First name" value={user.firstName} />
        <Field label="Last name" value={user.lastName} />
        <Field label="Email" value={user.email} />
        <Field label="Phone" value={user.phone} />
      </dl>
      <Button asChild variant="outline" className="mt-6">
        <Link to={appHref("messages")}>Message support to update</Link>
      </Button>
    </section>
  );
}
