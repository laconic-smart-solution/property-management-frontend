import { Input } from "@repo/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui";
import { useDebounce, usePagination, useUrlQueryParam } from "@repo/hooks";
import { Users } from "lucide-react";
import { useMemo, useState } from "react";
import { ConfirmAlertDialog } from "@tenant-management/components/ConfirmAlertDialog";
import { EmptyState } from "@tenant-management/components/EmptyState";
import {
  FilterBar,
  type FilterChip,
} from "@tenant-management/components/FilterBar";
import { PageHeader } from "@tenant-management/components/PageHeader";
import {
  ServerPagedTable,
  type Column,
} from "@tenant-management/components/ServerPagedTable";
import { StatusBadge } from "@tenant-management/components/StatusBadge";
import { CustomerActionsMenu } from "@tenant-management/features/customer/components/CustomerActionsMenu";
import {
  useDeleteTnntCustomer,
  useTnntCustomersPage,
} from "@tenant-management/shared/queries/tnnt-customer.query";
import type {
  CustomerStatusDto,
  CustomerTypeDto,
  TnntCustomerDto,
  TnntCustomerFilter,
} from "@tenant-management/shared/types/tnnt-api.types";

const STATUSES: CustomerStatusDto[] = ["ACTIVE", "INACTIVE", "BLACKLISTED"];
const TYPES: CustomerTypeDto[] = ["INDIVIDUAL", "CORPORATE"];

const NAME_PARAM = "name";
const STATUS_PARAM = "status";
const TYPE_PARAM = "type";

function fullName(c: TnntCustomerDto): string {
  const first = c.userFirstName?.trim() ?? "";
  const last = c.userLastName?.trim() ?? "";
  const name = [first, last].filter(Boolean).join(" ").trim();
  return name || "—";
}

function primaryDisplayName(c: TnntCustomerDto): string {
  if (c.customerType === "CORPORATE") return c.companyName?.trim() || "—";
  const person = fullName(c);
  if (person !== "—") return person;
  return c.companyName?.trim() || "—";
}

export function CustomerListPage() {
  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
    maxPageSize: 500,
  });

  const [nameFilter, setNameFilter] = useUrlQueryParam(NAME_PARAM, "");
  const debouncedNameFilter = useDebounce(nameFilter, 500);
  const [statusFilter, setStatusFilter] = useUrlQueryParam(STATUS_PARAM, "");
  const [typeFilter, setTypeFilter] = useUrlQueryParam(TYPE_PARAM, "");

  const deleteCustomer = useDeleteTnntCustomer();

  const filter = useMemo((): TnntCustomerFilter | undefined => {
    const f: TnntCustomerFilter = {};
    const n = debouncedNameFilter.trim();
    if (n) f.companyName = n;
    if (statusFilter && STATUSES.includes(statusFilter as CustomerStatusDto)) {
      f.status = statusFilter as CustomerStatusDto;
    }
    if (typeFilter && TYPES.includes(typeFilter as CustomerTypeDto)) {
      f.customerType = typeFilter as CustomerTypeDto;
    }
    return Object.keys(f).length > 0 ? f : undefined;
  }, [debouncedNameFilter, statusFilter, typeFilter]);

  const pageRequest = useMemo(
    () => ({ pageNumber: page, pageSize, filter }),
    [page, pageSize, filter],
  );

  const customersPageQuery = useTnntCustomersPage(pageRequest);
  const rows = useMemo(
    () => (customersPageQuery.data?.data ?? []).filter((c) => c.id != null),
    [customersPageQuery.data?.data],
  );

  const [pendingDisable, setPendingDisable] = useState<TnntCustomerDto | null>(null);

  const chips = useMemo((): FilterChip[] => {
    const out: FilterChip[] = [];
    if (nameFilter.trim()) {
      out.push({ id: "name", label: `Name: ${nameFilter.trim()}`, onRemove: () => setNameFilter("") });
    }
    if (statusFilter) {
      out.push({ id: "status", label: `Status: ${statusFilter}`, onRemove: () => setStatusFilter("") });
    }
    if (typeFilter) {
      out.push({ id: "type", label: `Type: ${typeFilter}`, onRemove: () => setTypeFilter("") });
    }
    return out;
  }, [nameFilter, statusFilter, typeFilter, setNameFilter, setStatusFilter, setTypeFilter]);

  const totalPages = customersPageQuery.data?.totalPages ?? 1;
  const totalCount = customersPageQuery.data?.totalCount ?? 0;

  const columns: Column<TnntCustomerDto>[] = [
    {
      id: "companyName",
      header: "Company / Name",
      sortable: true,
      sortValue: (r) => `${r.companyName ?? ""} ${r.userFirstName ?? ""} ${r.userLastName ?? ""}`.trim(),
      cell: (r) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-stone-900">{primaryDisplayName(r)}</p>
          <p className="truncate text-xs text-stone-500">
            {r.customerType === "CORPORATE"
              ? `Contact: ${fullName(r)}`
              : `Email: ${r.userEmail ?? "—"}`}
          </p>
        </div>
      ),
    },
    {
      id: "userAccount",
      header: "User Account",
      sortable: true,
      sortValue: (r) => String(r.userAccountId ?? r.userId ?? 0),
      cell: (r) => (
        <div className="min-w-0">
          <p className="font-mono text-xs text-stone-700">
            #{String(r.userAccountId ?? r.userId ?? "—")}
          </p>
          <p className="truncate text-xs text-stone-500">{r.userEmail ?? "—"}</p>
        </div>
      ),
    },
    {
      id: "customerType",
      header: "Type",
      sortable: true,
      sortValue: (r) => r.customerType ?? "",
      cell: (r) => (
        <StatusBadge tone="neutral">{r.customerType}</StatusBadge>
      ),
    },
    {
      id: "phone",
      header: "Phone",
      sortable: true,
      sortValue: (r) => r.phone ?? "",
      cell: (r) => <span className="text-stone-600">{r.phone ?? "—"}</span>,
    },
    {
      id: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status ?? "",
      cell: (r) => <StatusBadge>{r.status}</StatusBadge>,
    },
    {
      id: "nationality",
      header: "Nationality",
      sortable: true,
      sortValue: (r) => r.nationality ?? "",
      cell: (r) => <span className="text-stone-600">{r.nationality ?? "—"}</span>,
    },
    {
      id: "preferredLanguage",
      header: "Language",
      sortable: true,
      sortValue: (r) => r.preferredLanguage ?? "",
      cell: (r) => <span className="text-stone-600">{r.preferredLanguage ?? "—"}</span>,
    },
    {
      id: "createdAt",
      header: "Created At",
      sortable: true,
      sortValue: (r) => r.createdAt ?? "",
      cell: (r) => (
        <span className="text-stone-500 text-xs">
          {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      className: "w-14 text-right",
      cell: (r) => (
        <CustomerActionsMenu
          customer={r}
          onRequestDisable={setPendingDisable}
        />
      ),
    },
  ];

  if (customersPageQuery.isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[{ label: "Tenants", to: "/tenants" }]}
          title="Tenants"
        />
        <div className="rounded-lg border border-red-200 bg-red-50/80 p-6 text-sm text-red-900">
          Could not load tenants. Check the API base URL and try again.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Tenants", to: "/tenants" }]}
        title="Tenants"
      />

      <FilterBar
        chips={chips}
        left={
          <>
            <Input
              className="max-w-xs"
              placeholder="Search by name or company…"
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
            />
            <Select
              value={statusFilter === "" ? "__all__" : statusFilter}
              onValueChange={(v) => setStatusFilter(v === "__all__" ? "" : v)}
            >
              <SelectTrigger className="h-9 w-[min(100%,11rem)] min-w-[9rem]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All statuses</SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={typeFilter === "" ? "__all__" : typeFilter}
              onValueChange={(v) => setTypeFilter(v === "__all__" ? "" : v)}
            >
              <SelectTrigger className="h-9 w-[min(100%,11rem)] min-w-[9rem]">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All types</SelectItem>
                {TYPES.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      <ServerPagedTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => String(r.id)}
        pageNumber={page}
        pageSize={pageSize}
        totalPages={totalPages}
        totalCount={totalCount}
        onPageChange={setPage}
        onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        isLoading={customersPageQuery.isFetching}
        empty={
          <EmptyState
            icon={Users}
            title="No tenants found"
            description="Try adjusting filters."
          />
        }
      />

      <ConfirmAlertDialog
        open={pendingDisable != null}
        onOpenChange={(o) => !o && setPendingDisable(null)}
        title="Disable tenant?"
        description={
          pendingDisable
            ? `Disable "${pendingDisable.companyName ?? pendingDisable.id}"? They will no longer be able to access the system.`
            : undefined
        }
        confirmLabel="Disable"
        destructive
        pending={deleteCustomer.isPending}
        onConfirm={async () => {
          const id = pendingDisable?.id;
          if (id == null) return;
          await deleteCustomer.mutateAsync(id);
        }}
      />
    </div>
  );
}
