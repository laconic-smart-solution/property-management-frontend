import { Button } from "@repo/ui";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmAlertDialog } from "@tenant-management/components/ConfirmAlertDialog";
import { PageHeader } from "@tenant-management/components/PageHeader";
import { StatusBadge } from "@tenant-management/components/StatusBadge";
import { CustomerDrawer } from "@tenant-management/features/customer/components/CustomerDrawer";
import { parseRouteId } from "@tenant-management/lib/parse-route-id";
import {
  useDeleteTnntCustomer,
  useTnntCustomer,
} from "@tenant-management/shared/queries/tnnt-customer.query";

function displayNameForHeader(companyName: string | undefined, id: number): string {
  return companyName?.trim() || `User #${id}`;
}

export function CustomerDetailPage() {
  const { customerId: customerIdParam = "" } = useParams();
  const customerId = parseRouteId(customerIdParam);
  const navigate = useNavigate();

  const customerQuery = useTnntCustomer(customerId);
  const deleteCustomer = useDeleteTnntCustomer();
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (customerId === undefined) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-8 text-center text-stone-600">
        Invalid user id.{" "}
        <Link to="/tenants" className="font-medium text-primary hover:underline">
          Back to users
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
        User not found.{" "}
        <Link to="/tenants" className="font-medium text-primary hover:underline">
          Back to users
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
          { label: "Users", to: "/tenants" },
          { label: displayNameForHeader(customer.companyName, cid) },
        ]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {displayNameForHeader(customer.companyName, cid)}
            {customer.roleName?.trim() ? (
              <StatusBadge tone="neutral">{customer.roleName.trim()}</StatusBadge>
            ) : null}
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
              Edit
            </Button>
            <Button
              type="button"
              variant="outline"
              className="border-destructive/50 text-destructive hover:bg-destructive/10"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-4" />
              Delete
            </Button>
          </div>
        }
      />

      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-stone-900">User details</h3>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["Display name", customer.companyName],
              ["Email", customer.userEmail],
              ["Username", customer.username],
              ["Role", customer.roleName],
              ["User ID", customer.userId != null ? `#${customer.userId}` : undefined],
            ] as [string, string | undefined][]
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs uppercase tracking-wide text-stone-500">{label}</dt>
              <dd className="mt-0.5 text-sm font-medium text-stone-900">
                {value?.trim() || "—"}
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

      <ConfirmAlertDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete user?"
        description={`Remove "${displayNameForHeader(customer.companyName, cid)}"? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        pending={deleteCustomer.isPending}
        onConfirm={async () => {
          await deleteCustomer.mutateAsync(cid);
          navigate("/tenants");
        }}
      />
    </div>
  );
}
