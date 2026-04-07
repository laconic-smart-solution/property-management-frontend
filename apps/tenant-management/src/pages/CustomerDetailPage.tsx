import { Button } from "@repo/ui";
import { Pencil, Users } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageHeader } from "@tenant-management/components/PageHeader";
import { StatCard } from "@tenant-management/components/StatCard";
import { StatusBadge } from "@tenant-management/components/StatusBadge";
import { CustomerDrawer } from "@tenant-management/features/customer/components/CustomerDrawer";
import { parseRouteId } from "@tenant-management/lib/parse-route-id";
import { useTnntCustomer } from "@tenant-management/shared/queries/tnnt-customer.query";

export function CustomerDetailPage() {
  const { customerId: customerIdParam = "" } = useParams();
  const customerId = parseRouteId(customerIdParam);

  const customerQuery = useTnntCustomer(customerId);

  const [editDrawerOpen, setEditDrawerOpen] = useState(false);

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
          <Button
            type="button"
            variant="outline"
            onClick={() => setEditDrawerOpen(true)}
          >
            <Pencil className="size-4" />
            Edit Tenant
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Customer Type"
          value={customer.customerType ?? "—"}
          icon={Users}
        />
        <StatCard
          label="Preferred Language"
          value={customer.preferredLanguage ?? "—"}
        />
      </div>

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

      <CustomerDrawer
        open={editDrawerOpen}
        onOpenChange={setEditDrawerOpen}
        customer={customer}
      />
    </div>
  );
}
