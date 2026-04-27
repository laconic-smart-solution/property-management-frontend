import { Button } from "@repo/ui";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageHeader } from "@tenant-management/components/PageHeader";
import { StatusBadge } from "@tenant-management/components/StatusBadge";
import { CustomerDrawer } from "@tenant-management/features/customer/components/CustomerDrawer";
import { parseRouteId } from "@tenant-management/lib/parse-route-id";
import { useTnntCustomer } from "@tenant-management/shared/queries/tnnt-customer.query";
import { useLilyUser } from "@tenant-management/shared/queries/lily-user.query";

export function CustomerDetailPage() {
  const { customerId: customerIdParam = "" } = useParams();
  const customerId = parseRouteId(customerIdParam);

  const customerQuery = useTnntCustomer(customerId);
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const linkedUserId = customerQuery.data?.userId ?? customerQuery.data?.userAccountId;
  const linkedUserQuery = useLilyUser(linkedUserId, {
    enabled: linkedUserId != null,
  });

  if (customerId === undefined) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-8 text-center text-stone-600">
        Invalid customer id.{" "}
        <Link to="/tenants" className="font-medium text-primary hover:underline">
          Back to tenants
        </Link>
      </div>
    );
  }

  if (customerQuery.isPending) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-64 rounded-md bg-stone-200" />
        <div className="h-40 rounded-lg bg-stone-100" />
        <div className="h-60 rounded-lg bg-stone-100" />
      </div>
    );
  }

  if (customerQuery.isError || !customerQuery.data || customerQuery.data.id == null) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-8 text-center text-stone-600">
        Tenant not found.{" "}
        <Link to="/tenants" className="font-medium text-primary hover:underline">
          Back to tenants
        </Link>
      </div>
    );
  }

  const customer = customerQuery.data;
  const cid = customer.id!;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tenants", to: "/tenants" },
          { label: customer.companyName ?? `Tenant #${cid}` },
        ]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {customer.companyName ?? `Tenant #${cid}`}
            <StatusBadge>{customer.status}</StatusBadge>
          </span>
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditDrawerOpen(true)}
            >
              <Pencil className="size-4" />
              Edit Tenant
            </Button>
          </div>
        }
      />

      {/* Profile card */}
      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-stone-900">Profile details</h3>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["Company / Name", customer.companyName],
              ["Customer Type", customer.customerType],
              ["Phone", customer.phone],
              ["Nationality", customer.nationality],
              ["Tax ID", customer.taxId],
              ["Preferred Language", customer.preferredLanguage],
              ["Status", customer.status],
              ["Address", customer.address],
            ] as [string, string | undefined][]
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs uppercase tracking-wide text-stone-500">{label}</dt>
              <dd className="mt-0.5 text-sm font-medium text-stone-900">
                {value ?? "—"}
              </dd>
            </div>
          ))}
          <div>
            <dt className="text-xs uppercase tracking-wide text-stone-500">Created</dt>
            <dd className="mt-0.5 text-sm font-medium text-stone-900">
              {customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : "—"}
            </dd>
          </div>
        </dl>
      </div>

      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-stone-900">Linked user account</h3>
        {linkedUserId == null ? (
          <p className="mt-2 text-sm text-stone-500">No linked user account.</p>
        ) : linkedUserQuery.isPending ? (
          <p className="mt-2 text-sm text-stone-500">Loading user account…</p>
        ) : linkedUserQuery.isError || !linkedUserQuery.data ? (
          <p className="mt-2 text-sm text-red-600">
            Could not load linked user #{linkedUserId}.
          </p>
        ) : (
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">User ID</dt>
              <dd className="mt-0.5 font-mono text-sm font-medium text-stone-900">
                #{linkedUserQuery.data.id}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Name</dt>
              <dd className="mt-0.5 text-sm font-medium text-stone-900">
                {`${linkedUserQuery.data.firstName ?? ""} ${linkedUserQuery.data.lastName ?? ""}`.trim() || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Username</dt>
              <dd className="mt-0.5 text-sm font-medium text-stone-900">
                {linkedUserQuery.data.username ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Email</dt>
              <dd className="mt-0.5 text-sm font-medium text-stone-900">
                {linkedUserQuery.data.email ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Role</dt>
              <dd className="mt-0.5 text-sm font-medium text-stone-900">
                {linkedUserQuery.data.roleName ?? "—"}
              </dd>
            </div>
          </dl>
        )}
      </div>

      <CustomerDrawer
        open={editDrawerOpen}
        onOpenChange={setEditDrawerOpen}
        customer={customer}
      />

    </div>
  );
}
