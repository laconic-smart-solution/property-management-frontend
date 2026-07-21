import { Button, Input, showToast } from "@repo/ui";
import { useDebounce, usePagination, useUrlQueryParam } from "@repo/hooks";
import { Users } from "lucide-react";
import { useCallback, useMemo, useState, type MouseEvent } from "react";
import { useNavigate } from "react-router-dom";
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
import { CustomerContractsProgressPanel } from "@tenant-management/features/customer/components/CustomerContractsProgressPanel";
import { CustomerDrawer } from "@tenant-management/features/customer/components/CustomerDrawer";
import { ChangeUserCredentialsDialog } from "@tenant-management/features/customer/components/ChangeUserCredentialsDialog";
import { CustomerActionsMenu } from "@tenant-management/features/customer/components/CustomerActionsMenu";
import { CreateUserDialog } from "@tenant-management/features/users/CreateUserDialog";
import { AddUserToOrganizationDialog } from "@tenant-management/features/users/AddUserToOrganizationDialog";
import { ChangeUserRoleDialog } from "@tenant-management/features/users/ChangeUserRoleDialog";
import {
  useDeleteTnntCustomer,
  useTnntCustomersPage,
  useVerifyUserOtp,
} from "@tenant-management/shared/queries/tnnt-customer.query";
import type { TnntCustomerDto, TnntCustomerFilter } from "@tenant-management/shared/types/tnnt-api.types";

const NAME_PARAM = "name";

function fullName(c: TnntCustomerDto): string {
  const first = c.userFirstName?.trim() ?? "";
  const last = c.userLastName?.trim() ?? "";
  const name = [first, last].filter(Boolean).join(" ").trim();
  return name || "—";
}

function displayTitle(c: TnntCustomerDto): string {
  const person = fullName(c);
  if (person !== "—") return person;
  return c.username?.trim() || c.userEmail?.trim() || c.companyName?.trim() || "—";
}

function lilyUserIdOf(c: TnntCustomerDto): number | null {
  if (c.userId != null && c.userId > 0) return c.userId;
  if (c.userAccountId != null && c.userAccountId > 0) return c.userAccountId;
  if (c.id != null && c.id > 0) return c.id;
  return null;
}

export function CustomerListPage() {
  const navigate = useNavigate();
  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
    maxPageSize: 500,
  });

  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [addUserToOrgOpen, setAddUserToOrgOpen] = useState(false);
  const [expandedRowKeys, setExpandedRowKeys] = useState<Set<string>>(
    () => new Set(),
  );

  const [nameFilter, setNameFilter] = useUrlQueryParam(NAME_PARAM, "");
  const debouncedNameFilter = useDebounce(nameFilter, 500);

  const deleteCustomer = useDeleteTnntCustomer();
  const verifyOtp = useVerifyUserOtp();

  const filter = useMemo((): TnntCustomerFilter | undefined => {
    const n = debouncedNameFilter.trim();
    if (!n) return undefined;
    return { companyName: n };
  }, [debouncedNameFilter]);

  const pageRequest = useMemo(
    () => ({ pageNumber: page, pageSize, filter }),
    [page, pageSize, filter],
  );

  const customersPageQuery = useTnntCustomersPage(pageRequest);
  const rows = useMemo(
    () => (customersPageQuery.data?.data ?? []).filter((c) => c.id != null),
    [customersPageQuery.data?.data],
  );

  const [actionCustomer, setActionCustomer] = useState<TnntCustomerDto | null>(
    null,
  );
  const [credentialsOpen, setCredentialsOpen] = useState(false);
  const [changeRoleOpen, setChangeRoleOpen] = useState(false);
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [pendingVerify, setPendingVerify] = useState<TnntCustomerDto | null>(null);
  const [pendingDelete, setPendingDelete] = useState<TnntCustomerDto | null>(null);

  const verifyTargetLabel = pendingVerify ? displayTitle(pendingVerify) : "";
  const deleteTargetLabel = pendingDelete ? displayTitle(pendingDelete) : "";
  const credentialsUserId = actionCustomer
    ? lilyUserIdOf(actionCustomer)
    : null;

  const toggleExpand = useCallback((rowKey: string) => {
    setExpandedRowKeys((prev) => {
      const next = new Set(prev);
      if (next.has(rowKey)) next.delete(rowKey);
      else next.add(rowKey);
      return next;
    });
  }, []);

  const chips = useMemo((): FilterChip[] => {
    const out: FilterChip[] = [];
    if (nameFilter.trim()) {
      out.push({
        id: "name",
        label: `Search: ${nameFilter.trim()}`,
        onRemove: () => setNameFilter(""),
      });
    }
    return out;
  }, [nameFilter, setNameFilter]);

  const totalPages = customersPageQuery.data?.totalPages ?? 1;
  const totalCount = customersPageQuery.data?.totalCount ?? 0;

  const columns: Column<TnntCustomerDto>[] = [
    {
      id: "user",
      header: "User",
      sortable: true,
      sortValue: (r) =>
        `${r.userFirstName ?? ""} ${r.userLastName ?? ""} ${r.username ?? ""}`.trim(),
      cell: (r) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-stone-900">{displayTitle(r)}</p>
          <p className="truncate text-xs text-stone-500">
            {r.username?.trim() ? `@${r.username.trim()}` : r.userEmail ?? "—"}
          </p>
        </div>
      ),
    },
    {
      id: "email",
      header: "Email",
      sortable: true,
      sortValue: (r) => r.userEmail ?? "",
      cell: (r) => (
        <span className="text-stone-600">{r.userEmail?.trim() || "—"}</span>
      ),
    },
    {
      id: "role",
      header: "Role",
      sortable: true,
      sortValue: (r) => r.roleName ?? "",
      cell: (r) =>
        r.roleName?.trim() ? (
          <StatusBadge tone="neutral">{r.roleName.trim()}</StatusBadge>
        ) : (
          <span className="text-stone-500">—</span>
        ),
    },
    {
      id: "userId",
      header: "User ID",
      sortable: true,
      sortValue: (r) => String(r.userAccountId ?? r.userId ?? 0),
      cell: (r) => (
        <span className="font-mono text-xs text-stone-700">
          #{String(r.userAccountId ?? r.userId ?? "—")}
        </span>
      ),
    },
    {
      id: "createdAt",
      header: "Created",
      sortable: true,
      sortValue: (r) => r.createdAt ?? "",
      cell: (r) => (
        <span className="text-xs text-stone-500">
          {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      className: "w-14 text-right",
      cell: (r) => (
        <div
          className="flex justify-end"
          onClick={(e: MouseEvent) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <CustomerActionsMenu
            customer={r}
            onRequestCredentials={(c) => {
              if (lilyUserIdOf(c) == null) {
                showToast.error({
                  title: "Cannot change credentials",
                  description: "This user has no linked Lily user id.",
                });
                return;
              }
              setActionCustomer(c);
              setCredentialsOpen(true);
            }}
            onRequestChangeRole={(c) => {
              setActionCustomer(c);
              setChangeRoleOpen(true);
            }}
            onRequestVerifyOtp={setPendingVerify}
            onRequestEdit={(c) => {
              setActionCustomer(c);
              setEditDrawerOpen(true);
            }}
            onRequestDelete={setPendingDelete}
          />
        </div>
      ),
    },
  ];

  if (customersPageQuery.isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[{ label: "Users", to: "/tenants" }]}
          title="Users"
          actions={
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setAddUserToOrgOpen(true)}>
                Add user to organization
              </Button>
              <Button type="button" onClick={() => setCreateUserOpen(true)}>
                Create user
              </Button>
            </div>
          }
        />
        <CreateUserDialog open={createUserOpen} onOpenChange={setCreateUserOpen} />
        <AddUserToOrganizationDialog
          open={addUserToOrgOpen}
          onOpenChange={setAddUserToOrgOpen}
        />
        <div className="rounded-lg border border-red-200 bg-red-50/80 p-6 text-sm text-red-900">
          Could not load users. Check the API base URL and try again.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Users", to: "/tenants" }]}
        title="Users"
        description="Organization members from the Lily user directory. Expand a row to load service agreement and rental contract progress."
        actions={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setAddUserToOrgOpen(true)}>
              Add user to organization
            </Button>
            <Button type="button" onClick={() => setCreateUserOpen(true)}>
              Create user
            </Button>
          </div>
        }
      />

      <FilterBar
        chips={chips}
        left={
          <Input
            className="max-w-md"
            placeholder="Search by name, email, or partial name…"
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
          />
        }
      />

      <ServerPagedTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => String(r.id)}
        onRowClick={(r) => {
          if (r.id == null) return;
          navigate(`/tenants/${String(r.id)}`);
        }}
        getRowAriaLabel={(r) => `Open user ${displayTitle(r)}`}
        pageNumber={page}
        pageSize={pageSize}
        totalPages={totalPages}
        totalCount={totalCount}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        isLoading={customersPageQuery.isFetching}
        expandedRowKeys={expandedRowKeys}
        onToggleExpand={toggleExpand}
        getExpandAriaLabel={(r, expanded) =>
          expanded
            ? `Hide contracts for ${displayTitle(r)}`
            : `Show contracts for ${displayTitle(r)}`
        }
        renderExpandedRow={(r) => (
          <CustomerContractsProgressPanel lilyUserId={lilyUserIdOf(r)} />
        )}
        empty={
          <EmptyState
            icon={Users}
            title="No users found"
            description="Try another search, or invite people from your identity provider."
          />
        }
      />

      <CustomerDrawer
        open={editDrawerOpen}
        onOpenChange={(open) => {
          setEditDrawerOpen(open);
          if (!open) setActionCustomer(null);
        }}
        customer={actionCustomer}
      />

      <ChangeUserRoleDialog
        open={changeRoleOpen}
        onOpenChange={(open) => {
          setChangeRoleOpen(open);
          if (!open) setActionCustomer(null);
        }}
        customer={actionCustomer}
      />

      {credentialsOpen && credentialsUserId != null ? (
        <ChangeUserCredentialsDialog
          open
          onOpenChange={(open) => {
            setCredentialsOpen(open);
            if (!open) setActionCustomer(null);
          }}
          userId={credentialsUserId}
          currentEmail={actionCustomer?.userEmail?.trim() ?? ""}
          currentUsername={actionCustomer?.username?.trim() ?? ""}
        />
      ) : null}

      <ConfirmAlertDialog
        open={pendingVerify != null}
        onOpenChange={(o) => !o && setPendingVerify(null)}
        title="Mark OTP as verified?"
        description={
          pendingVerify
            ? `Mark "${verifyTargetLabel}" as OTP-verified? They will be treated as a verified user without entering an OTP.`
            : undefined
        }
        confirmLabel="Mark verified"
        pending={verifyOtp.isPending}
        onConfirm={async () => {
          const userId = pendingVerify ? lilyUserIdOf(pendingVerify) : null;
          if (userId == null) {
            showToast.error({
              title: "Cannot verify OTP",
              description: "This user has no linked Lily user id.",
            });
            return;
          }
          await verifyOtp.mutateAsync(userId);
          setPendingVerify(null);
        }}
      />

      <ConfirmAlertDialog
        open={pendingDelete != null}
        onOpenChange={(o) => !o && setPendingDelete(null)}
        title="Delete user?"
        description={
          pendingDelete
            ? `Remove "${deleteTargetLabel}"? This cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        pending={deleteCustomer.isPending}
        onConfirm={async () => {
          const id = pendingDelete?.id;
          if (id == null) return;
          await deleteCustomer.mutateAsync(id);
          setPendingDelete(null);
        }}
      />

      <CreateUserDialog open={createUserOpen} onOpenChange={setCreateUserOpen} />
      <AddUserToOrganizationDialog
        open={addUserToOrgOpen}
        onOpenChange={setAddUserToOrgOpen}
      />
    </div>
  );
}
