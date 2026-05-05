import { Button } from "@repo/ui";
import { Pencil, Trash2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmAlertDialog } from "@tenant-management/components/ConfirmAlertDialog";
import { PageHeader } from "@tenant-management/components/PageHeader";
import { StatusBadge } from "@tenant-management/components/StatusBadge";
import { CustomerDrawer } from "@tenant-management/features/customer/components/CustomerDrawer";
import { cn } from "@tenant-management/lib/cn";
import { parseRouteId } from "@tenant-management/lib/parse-route-id";
import {
  useDeleteTnntCustomer,
  useTnntCustomer,
} from "@tenant-management/shared/queries/tnnt-customer.query";
import type {
  CustomerStatusDto,
  CustomerTypeDto,
  PreferredLanguageDto,
  TnntCustomerDto,
} from "@tenant-management/shared/types/tnnt-api.types";

function formatOptional(value: string | null | undefined): string {
  const t = (value ?? "").trim();
  return t || "—";
}

function fullPersonName(c: TnntCustomerDto): string {
  const first = c.userFirstName?.trim() ?? "";
  const last = c.userLastName?.trim() ?? "";
  return [first, last].filter(Boolean).join(" ").trim();
}

/** Primary label for the person in the Lily directory */
function displayTitleForCustomer(c: TnntCustomerDto, id: number): string {
  const person = fullPersonName(c);
  if (person) return person;
  return (
    c.username?.trim() ||
    c.userEmail?.trim() ||
    c.companyName?.trim() ||
    `User #${id}`
  );
}

function customerTypeLabel(t?: CustomerTypeDto): string {
  if (t === "INDIVIDUAL") return "Individual";
  if (t === "CORPORATE") return "Corporate";
  return "—";
}

function statusLabel(s?: CustomerStatusDto): string {
  if (!s) return "—";
  const map: Record<CustomerStatusDto, string> = {
    ACTIVE: "Active",
    INACTIVE: "Inactive",
    BLACKLISTED: "Blacklisted",
  };
  return map[s] ?? s;
}

function languageLabel(l?: PreferredLanguageDto): string {
  if (l === "EN") return "English";
  if (l === "TH") return "Thai";
  return "—";
}

function formatInstant(iso: string | undefined): string {
  if (!iso?.trim()) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function enableLabel(v: number | undefined): string {
  if (v === 1) return "Yes";
  if (v === 0) return "No";
  return "—";
}

function DetailRow({
  label,
  value,
  mono,
  spanFull,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
  spanFull?: boolean;
}) {
  return (
    <div className={cn(spanFull ? "sm:col-span-2 xl:col-span-3" : undefined)}>
      <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</dt>
      <dd
        className={cn(
          "mt-0.5 text-sm text-stone-900",
          mono ? "font-mono text-[13px] leading-snug" : "font-medium",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function ProfileSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-stone-200 bg-white shadow-sm">
      <div className="border-b border-stone-100 px-5 py-4 sm:px-6">
        <h2 className="text-base font-semibold text-stone-900">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-stone-500">{description}</p>
        ) : null}
      </div>
      <div className="px-5 py-4 sm:px-6">
        <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</dl>
      </div>
    </section>
  );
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
  const title = displayTitleForCustomer(customer, cid);
  const personName = fullPersonName(customer);
  const username = formatOptional(customer.username);
  const email = formatOptional(customer.userEmail);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Users", to: "/tenants" },
          { label: title },
        ]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {title}
            {customer.roleName?.trim() ? (
              <StatusBadge tone="neutral">{customer.roleName.trim()}</StatusBadge>
            ) : null}
            {customer.status === "ACTIVE" ? (
              <StatusBadge tone="success">Active</StatusBadge>
            ) : customer.status === "INACTIVE" ? (
              <StatusBadge tone="neutral">Inactive</StatusBadge>
            ) : customer.status === "BLACKLISTED" ? (
              <StatusBadge tone="danger">Blacklisted</StatusBadge>
            ) : null}
          </span>
        }
        description="Lily user profile and organization membership details."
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

      {/* Hero profile strip */}
      <div className="rounded-xl border border-stone-200 bg-gradient-to-br from-stone-50 to-white px-5 py-6 shadow-sm sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Profile</p>
        <div className="mt-2 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3">
          <h3 className="text-2xl font-semibold tracking-tight text-stone-900">{title}</h3>
          {personName && customer.companyName?.trim() && personName !== customer.companyName.trim() ? (
            <span className="text-sm text-stone-500 sm:pt-1">
              {formatOptional(customer.companyName)}
            </span>
          ) : null}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-stone-600">
          {username !== "—" ? (
            <span>
              <span className="text-stone-500">Username</span>{" "}
              <span className="font-medium text-stone-900">{username}</span>
            </span>
          ) : null}
          {email !== "—" ? (
            <span>
              <span className="text-stone-500">Email</span>{" "}
              <span className="font-medium text-stone-900">{email}</span>
            </span>
          ) : null}
        </div>
      </div>

      <ProfileSection
        title="Identity"
        description="Name and account identifiers from the Lily user directory."
      >
        <DetailRow label="First name" value={formatOptional(customer.userFirstName)} />
        <DetailRow label="Last name" value={formatOptional(customer.userLastName)} />
        <DetailRow label="Username" value={username} />
        <DetailRow label="Email" value={email} />
        <DetailRow
          label="Lily user id"
          value={customer.userId != null ? `#${customer.userId}` : "—"}
          mono
        />
        <DetailRow
          label="User account id"
          value={customer.userAccountId != null ? `#${customer.userAccountId}` : "—"}
          mono
        />
      </ProfileSection>

      <ProfileSection
        title="Organization membership"
        description="This member’s role and status in your workspace."
      >
        <DetailRow label="Member record id" value={`#${cid}`} mono />
        <DetailRow label="Role" value={formatOptional(customer.roleName)} />
        <DetailRow
          label="Role id"
          value={customer.roleId != null ? `#${customer.roleId}` : "—"}
          mono
        />
        <DetailRow label="Account enabled" value={enableLabel(customer.isEnable)} />
        <DetailRow label="Member since" value={formatInstant(customer.createdAt)} />
        <DetailRow label="Last updated" value={formatInstant(customer.updatedAt)} />
      </ProfileSection>

      <ProfileSection
        title="Customer record"
        description="Tenant customer profile used for contracts and billing (editable via Edit)."
      >
        <DetailRow
          label="Company / display name"
          value={formatOptional(customer.companyName)}
          spanFull
        />
        <DetailRow label="Customer type" value={customerTypeLabel(customer.customerType)} />
        <DetailRow label="Status" value={statusLabel(customer.status)} />
        <DetailRow label="Preferred language" value={languageLabel(customer.preferredLanguage)} />
        <DetailRow label="Phone" value={formatOptional(customer.phone)} />
        <DetailRow label="Nationality" value={formatOptional(customer.nationality)} />
        <DetailRow label="Tax ID" value={formatOptional(customer.taxId)} mono />
        <DetailRow
          label="Address"
          value={
            customer.address?.trim() ? (
              <span className="whitespace-pre-wrap font-normal">{customer.address.trim()}</span>
            ) : (
              "—"
            )
          }
          spanFull
        />
      </ProfileSection>

      <CustomerDrawer
        open={editDrawerOpen}
        onOpenChange={setEditDrawerOpen}
        customer={customer}
      />

      <ConfirmAlertDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete user?"
        description={`Remove "${displayTitleForCustomer(customer, cid)}"? This cannot be undone.`}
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
