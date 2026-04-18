import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import {
  leaseContractPeriodLabel,
  leaseContractRentLabel,
  leaseFormDataForContract,
  leaseListSubtitle,
  leaseListTitle,
} from "@customer-app/features/leases/lib/lease-contract-view";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { toCustomerUserView } from "@customer-app/shared/lib/customer-user";
import { useCustomerLeaseContractsPage } from "@customer-app/shared/queries/customer-lease-contract.query";

const links = [
  { to: "/profile/edit", label: "Edit profile" },
  { to: "/profile/documents", label: "My documents" },
  { to: "/profile/payment-methods", label: "Payment methods" },
  { to: "/profile/notifications", label: "Notification settings" },
  { to: "/leases", label: "My leases" },
] as const;

export function ProfilePage() {
  const session = useAuthSession();
  const user = toCustomerUserView(session);
  const leasesQuery = useCustomerLeaseContractsPage(1, 8);
  const first = leasesQuery.data?.data?.[0];
  const firstForm = first ? leaseFormDataForContract(first) : null;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="flex flex-col items-center text-center">
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.fullName}
            className="h-20 w-20 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/15 text-2xl font-bold text-primary">
            {user.initials}
          </div>
        )}
        <h1 className="mt-3 text-xl font-bold">{user.fullName}</h1>
        <p className="text-sm text-muted-foreground">{user.email}</p>
      </div>
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="text-xs font-semibold uppercase text-muted-foreground">
          Primary lease
        </p>
        {leasesQuery.isPending ? (
          <p className="mt-2 text-sm text-muted-foreground">Loading…</p>
        ) : first ? (
          <>
            <p className="mt-1 font-medium">{leaseListTitle(first)}</p>
            <p className="text-sm text-muted-foreground">
              {leaseListSubtitle(first, firstForm)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {leaseContractPeriodLabel(first, firstForm)}
            </p>
            <p className="text-sm text-muted-foreground">
              {leaseContractRentLabel(first, firstForm)}
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            No active lease contracts yet. Open{" "}
            <span className="font-medium">My leases</span> for the full list.
          </p>
        )}
        <Button asChild variant="outline" size="sm" className="mt-3">
          <Link to="/leases">View leases</Link>
        </Button>
      </div>
      {/* <ul className="overflow-hidden rounded-2xl border border-border bg-card">
        {links.map((l) => (
          <li key={l.to} className="border-b border-border last:border-b-0">
            <Link
              to={l.to}
              className="flex items-center justify-between px-4 py-3 text-sm font-medium hover:bg-accent/50"
            >
              {l.label}
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul> */}
      <p className="text-center text-xs text-muted-foreground">
        Profile information is synced from your sign-in account.
      </p>
    </div>
  );
}
