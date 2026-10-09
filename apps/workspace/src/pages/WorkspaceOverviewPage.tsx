import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil } from "lucide-react";
import { readSessionFromCookies } from "@repo/auth-shared";
import { useAuthStore } from "@repo/auth-ui";
import { SavedWorkspaceLayoutView } from "@workspace/builder/SavedWorkspaceLayoutView";
import { WorkspaceBookingDialog } from "@workspace/components/WorkspaceBookingDialog";
import { WorkspaceContractDialog } from "@workspace/components/WorkspaceContractDialog";
import { WorkspaceCustomerFilter } from "@workspace/components/WorkspaceCustomerFilter";
import { WorkspaceDateFilter } from "@workspace/components/WorkspaceDateFilter";
import {
  ALL_CUSTOMERS_VALUE,
  WORKSPACE_CUSTOMERS_MOCK,
} from "@workspace/shared/lib/workspace-customers.mock";
import { formatDateRangeLabel } from "@workspace/shared/lib/workspace-date-range";
import { defaultWorkspaceFilters } from "@workspace/shared/lib/workspace-filters";
import { useWorkspaceRoles } from "@workspace/shared/queries/use-workspace-roles";

export function WorkspaceOverviewPage() {
  const [filters, setFilters] = useState(defaultWorkspaceFilters);
  const [isBookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [isContractDialogOpen, setContractDialogOpen] = useState(false);
  const { roles } = useWorkspaceRoles();

  const user = useAuthStore((s) => s.user);
  const session = readSessionFromCookies();
  const effectiveUser = user ?? session?.user;
  const canEditLayout =
    effectiveUser?.role === "admin" ||
    effectiveUser?.email?.toLowerCase().includes("admin") ||
    effectiveUser?.name?.toLowerCase().includes("admin");

  const myAccountLabel = effectiveUser?.email
    ? `My Account (${effectiveUser.email})`
    : effectiveUser?.name
      ? `My Account (${effectiveUser.name})`
      : "My Account (Admin)";

  const defaultAdminRoleId = useMemo(() => {
    if (effectiveUser?.roleId) return effectiveUser.roleId;
    const matchRole = roles.find(
      (r) =>
        (effectiveUser?.roleName && r.name.toLowerCase() === effectiveUser.roleName.toLowerCase()) ||
        r.name.toLowerCase() === "admin" ||
        r.name.toLowerCase() === "manager" ||
        r.id === 2,
    );
    return matchRole?.id ?? 2;
  }, [effectiveUser, roles]);

  const activeRoleName = myAccountLabel;
  const activeRoleId = defaultAdminRoleId;

  const selectedCustomerName =
    filters.customerId === ALL_CUSTOMERS_VALUE
      ? "all customers"
      : (WORKSPACE_CUSTOMERS_MOCK.find((c) => c.id === filters.customerId)?.name ??
        "all customers");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-[11px] text-stone-400">
          Showing {selectedCustomerName} · {formatDateRangeLabel(filters.range)}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
          <WorkspaceDateFilter
            value={filters.range}
            onChange={(range) => setFilters((f) => ({ ...f, range }))}
          />
          <WorkspaceCustomerFilter
            value={filters.customerId}
            onChange={(customerId) => setFilters((f) => ({ ...f, customerId }))}
          />
          {canEditLayout && (
            <Link
              to="builder"
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary transition-all hover:bg-primary/20 hover:shadow-2xs active:scale-95"
            >
              <Pencil className="size-3.5" />
              <span>Edit layout</span>
            </Link>
          )}
        </div>
      </div>

      {/* Render the actual canvas layout placed and saved from the layout editor */}
      <SavedWorkspaceLayoutView
        role={activeRoleName}
        roleId={activeRoleId}
      />

      <WorkspaceBookingDialog
        open={isBookingDialogOpen}
        onOpenChange={setBookingDialogOpen}
      />
      <WorkspaceContractDialog
        open={isContractDialogOpen}
        onOpenChange={setContractDialogOpen}
      />
    </div>
  );
}
