import { readSessionFromCookies } from "@repo/auth-shared";
import { RequirePermission } from "@repo/admin-access";
import { DocumentManager } from "@repo/document-manager";
import { usePagination } from "@repo/hooks";
import {
  Button,
  EmptyState,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui";
import { FileText, Loader2, Mail, Pencil, Plus, Receipt, ShieldCheck, Trash2, UserCog, UserRound } from "lucide-react";
import { type MouseEvent, type ReactNode, useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import {
  createContractApis,
  useServiceContractsPageableQuery,
  type ServiceContractDto,
} from "@repo/contract";
import {
  createRentalContractApis,
  useRentalContractsPageableQuery,
  type RentalContractDto,
} from "@repo/rental-contract";
import { CustomerInvoicesTabPanel } from "@tenant-management/features/customer/components/CustomerInvoicesTabPanel";
import { CustomerBookingsTabPanel } from "@tenant-management/features/customer/components/CustomerBookingsTabPanel";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmAlertDialog } from "@tenant-management/components/ConfirmAlertDialog";
import type { Column } from "@tenant-management/components/DataTable";
import { PageHeader } from "@tenant-management/components/PageHeader";
import { ServerPagedTable } from "@tenant-management/components/ServerPagedTable";
import { StatusBadge } from "@tenant-management/components/StatusBadge";
import { CustomerEditDialog } from "@tenant-management/features/customer/components/CustomerEditDialog";
import { ChangeUserCredentialsDialog } from "@tenant-management/features/customer/components/ChangeUserCredentialsDialog";
import { cn } from "@tenant-management/lib/cn";
import { parseRouteId } from "@tenant-management/lib/parse-route-id";
import {
  displayNameFromLilyUser,
  isCompanyLilyUser,
} from "@tenant-management/shared/lib/lily-user-company";
import { ChangeUserRoleDialog } from "@tenant-management/features/users/ChangeUserRoleDialog";
import {
  useDeleteTnntCustomer,
  useTnntCustomer,
  useVerifyUserOtp,
} from "@tenant-management/shared/queries/tnnt-customer.query";
import {
  contractLinkedEntityDetailPath,
  lilyRentalContractAdminDetailPath,
  lilyServiceContractAdminDetailPath,
  serviceOfferDetailPath,
} from "@tenant-management/shared/lib/contract-admin-paths";
import { getSvoServiceOfferById } from "@tenant-management/shared/services/svo-service-offer.service";
import type {
  CustomerStatusDto,
  CustomerTypeDto,
  PreferredLanguageDto,
  TnntCustomerDto,
} from "@tenant-management/shared/types/tnnt-api.types";

function swallowRowNav(e: MouseEvent<HTMLAnchorElement>): void {
  e.stopPropagation();
}

function serviceIdsForContractRow(r: ServiceContractDto): number[] {
  const fromMulti = Array.isArray(r.serviceIds) ? r.serviceIds.filter((id) => id > 0) : [];
  if (fromMulti.length > 0) return fromMulti;
  if (r.serviceId != null && r.serviceId > 0) return [r.serviceId];
  return [];
}

function formatOptional(value: string | null | undefined): string {
  const t = (value ?? "").trim();
  return t || "—";
}

function fullPersonName(c: TnntCustomerDto): string {
  if (isCompanyLilyUser({ lastName: c.userLastName }) || c.customerType === "CORPORATE") {
    return c.companyName?.trim() || c.userFirstName?.trim() || "";
  }
  const first = c.userFirstName?.trim() ?? "";
  const last = c.userLastName?.trim() ?? "";
  return [first, last].filter(Boolean).join(" ").trim();
}

/** Primary label for the person in the Lily directory */
function displayTitleForCustomer(c: TnntCustomerDto, id: number): string {
  const fromUser = displayNameFromLilyUser({
    firstName: c.userFirstName,
    lastName: c.userLastName,
    username: c.username,
    email: c.userEmail,
    id: c.userId ?? id,
  });
  if (fromUser) return fromUser;
  return c.companyName?.trim() || `User #${id}`;
}

function customerTypeLabel(t?: CustomerTypeDto): string {
  if (t === "INDIVIDUAL") return "Individual";
  if (t === "CORPORATE") return "Company";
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

/** Tenant customer profile block applies only to organization members with the Customer role. */
function isCustomerOrganizationRole(roleName: string | null | undefined): boolean {
  return roleName?.trim().toLowerCase() === "customer";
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

function formatDateOnly(iso: string | undefined): string {
  if (!iso?.trim()) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString();
}

const thbFormat = new Intl.NumberFormat("en-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 2,
});

function formatAgreedPriceThb(amount: number | null | undefined): string {
  if (amount == null) return "—";
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) return "—";
  return thbFormat.format(n);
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

/** Lily user id attached to documents (`USER_DOCUMENT`). */
function userDocumentEntityId(c: TnntCustomerDto): number | null {
  const a = c.userAccountId;
  if (a != null && a > 0) return a;
  const u = c.userId;
  if (u != null && u > 0) return u;
  return null;
}

export function CustomerDetailPage() {
  const { customerId: customerIdParam = "" } = useParams();
  const customerId = parseRouteId(customerIdParam);
  const navigate = useNavigate();

  const customerQuery = useTnntCustomer(customerId);
  const deleteCustomer = useDeleteTnntCustomer();
  const verifyOtp = useVerifyUserOtp();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [verifyOtpOpen, setVerifyOtpOpen] = useState(false);
  const [changeRoleOpen, setChangeRoleOpen] = useState(false);
  const [credentialsOpen, setCredentialsOpen] = useState(false);

  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
    maxPageSize: 100,
  });

  const {
    page: rentalPage,
    pageSize: rentalPageSize,
    setPage: setRentalPage,
    setPageSize: setRentalPageSize,
  } = usePagination({
    pageParam: "rentalPage",
    pageSizeParam: "rentalPageSize",
    defaultPage: 1,
    defaultPageSize: 10,
    maxPageSize: 100,
  });

  const customer = customerQuery.data;
  const cid = customer?.id;
  const lilyCustomerUserId =
    customer?.userId != null && customer.userId > 0 ? customer.userId : null;

  const serviceContractsApis = useMemo(() => createContractApis(), []);

  const serviceContractsPageRequest = useMemo(
    () => ({
      pageNumber: page,
      pageSize,
      sortBy: "updatedAt",
      sortOrder: "DESC" as const,
      filter: lilyCustomerUserId != null ? { customerUserId: lilyCustomerUserId } : {},
    }),
    [page, pageSize, lilyCustomerUserId],
  );

  const serviceContractsQ = useServiceContractsPageableQuery(
    serviceContractsApis,
    serviceContractsPageRequest,
    {
      enabled: customerQuery.isSuccess && lilyCustomerUserId != null,
    },
  );

  const rentalContractsApis = useMemo(() => createRentalContractApis(), []);

  const rentalContractsPageRequest = useMemo(
    () => ({
      pageNumber: rentalPage,
      pageSize: rentalPageSize,
      sortBy: "updatedAt",
      sortOrder: "DESC" as const,
      filter: lilyCustomerUserId != null ? { customerUserId: lilyCustomerUserId } : {},
    }),
    [rentalPage, rentalPageSize, lilyCustomerUserId],
  );

  const rentalContractsQ = useRentalContractsPageableQuery(
    rentalContractsApis,
    rentalContractsPageRequest,
    {
      enabled: customerQuery.isSuccess && lilyCustomerUserId != null,
    },
  );

  const serviceContractsData = serviceContractsQ.data;
  const offerIds = useMemo(() => {
    const s = new Set<number>();
    for (const r of serviceContractsData?.items ?? []) {
      for (const id of serviceIdsForContractRow(r)) {
        if (id > 0) s.add(id);
      }
    }
    return [...s];
  }, [serviceContractsData]);

  const contractsListReady =
    lilyCustomerUserId != null &&
    customerQuery.isSuccess &&
    serviceContractsQ.isSuccess &&
    (serviceContractsData?.items?.length ?? 0) > 0;

  const offerQueries = useQueries({
    queries: offerIds.map((id) => ({
      queryKey: ["tenant-management", "svo-service-offer", id] as const,
      queryFn: () => getSvoServiceOfferById(id),
      staleTime: 5 * 60_000,
      enabled: contractsListReady && offerIds.length > 0,
    })),
  });

  const offerLabelById = useMemo(() => {
    const m = new Map<number, string>();
    for (let i = 0; i < offerIds.length; i++) {
      const id = offerIds[i]!;
      const row = offerQueries[i]?.data;
      if (row) {
        const name = row.serviceName?.trim();
        const code = row.serviceCode?.trim();
        m.set(
          id,
          name?.length ? (code ? `${name} (${code})` : name) : `Service #${id}`,
        );
      }
    }
    return m;
  }, [offerIds, offerQueries]);

  const sessionUser = readSessionFromCookies()?.user;
  const documentUploadedBy = sessionUser?.name ?? sessionUser?.email ?? "";

  const serviceColumns: Column<ServiceContractDto>[] = [
      {
        id: "id",
        header: "ID",
        sortable: true,
        sortValue: (r) => r.id,
        cell: (r) => (
          <span className="font-mono text-xs text-stone-600">#{r.id}</span>
        ),
      },
      {
        id: "services",
        header: "Services",
        sortable: false,
        cell: (r) => {
          const serviceIdsUi = serviceIdsForContractRow(r);
          if (serviceIdsUi.length === 0) {
            return <span className="text-stone-500">—</span>;
          }
          return (
            <div className="min-w-0 max-w-xl">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                {serviceIdsUi.map((sid, idx) => {
                  const offerIdx = sid > 0 ? offerIds.indexOf(sid) : -1;
                  const loading =
                    offerIdx >= 0 &&
                    offerQueries[offerIdx]?.isLoading === true &&
                    !offerLabelById.has(sid);
                  const label =
                    sid > 0 ? offerLabelById.get(sid) ?? `Service #${sid}` : "—";

                  return (
                    <span key={`${r.id}-${sid}-${idx}`} className="inline-flex max-w-full">
                      {idx > 0 ? (
                        <span className="mx-0.5 select-none text-stone-400" aria-hidden>
                          ·
                        </span>
                      ) : null}
                      {sid < 1 ? (
                        <span className="text-stone-500">—</span>
                      ) : loading ? (
                        <span className="inline-flex items-center gap-1 text-stone-500">
                          <Loader2 className="size-3 shrink-0 animate-spin" aria-hidden />
                          <span className="truncate font-mono text-xs">#{sid}</span>
                        </span>
                      ) : (
                        <Link
                          to={serviceOfferDetailPath(sid)}
                          title={offerLabelById.get(sid) ?? `Service #${sid}`}
                          onClick={swallowRowNav}
                          className="max-w-[14rem] truncate text-xs font-medium text-primary hover:underline"
                        >
                          {label}
                        </Link>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        },
      },
      {
        id: "entity",
        header: "Entity",
        sortable: true,
        sortValue: (r) =>
          `${(r.entityType ?? "").trim().toUpperCase()}:${r.entityId ?? 0}`,
        cell: (r) => {
          if (!r.entityType?.trim()) {
            return <span className="text-stone-500">—</span>;
          }
          const entityPath = contractLinkedEntityDetailPath(r.entityType, r.entityId);
          if (entityPath) {
            return (
              <Link
                to={entityPath}
                onClick={(e) => e.stopPropagation()}
                className="text-xs font-medium text-primary hover:underline"
              >
                {r.entityType}
                {r.entityId != null ? ` #${r.entityId}` : ""}
              </Link>
            );
          }
          return (
            <span className="text-xs text-stone-700">
              {r.entityType}
              {r.entityId != null ? ` #${r.entityId}` : ""}
            </span>
          );
        },
      },
      {
        id: "period",
        header: "Period",
        sortable: true,
        sortValue: (r) => r.contractStartDate ?? "",
        cell: (r) => (
          <span className="whitespace-nowrap text-xs text-stone-600">
            {formatDateOnly(r.contractStartDate)} → {formatDateOnly(r.contractEndDate)}
          </span>
        ),
      },
      {
        id: "billing",
        header: "Billing",
        sortable: true,
        sortValue: (r) => String(r.billingCycle ?? ""),
        cell: (r) => (
          <span className="text-xs text-stone-700">{formatOptional(String(r.billingCycle ?? ""))}</span>
        ),
      },
      {
        id: "updatedAt",
        header: "Updated",
        sortable: true,
        sortValue: (r) => r.updatedAt ?? "",
        cell: (r) => (
          <span className="whitespace-nowrap text-xs text-stone-600">{formatDateOnly(r.updatedAt)}</span>
        ),
      },
      {
        id: "actions",
        header: "",
        className: "w-28 text-right",
        cell: (r) => (
          <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
            <Link
              to={lilyServiceContractAdminDetailPath(r.id)}
              onClick={(e) => e.stopPropagation()}
              className="text-xs font-medium text-primary hover:underline"
            >
              Open
            </Link>
          </div>
        ),
      },
    ];

  const rentalColumns: Column<RentalContractDto>[] = [
    {
      id: "id",
      header: "ID",
      sortable: true,
      sortValue: (r) => r.id,
      cell: (r) => (
        <span className="font-mono text-xs text-stone-600">#{r.id}</span>
      ),
    },
    {
      id: "entity",
      header: "Entity",
      sortable: true,
      sortValue: (r) =>
        `${(r.entityType ?? "").trim().toUpperCase()}:${r.entityId ?? 0}`,
      cell: (r) => {
        if (!r.entityType?.trim()) {
          return <span className="text-stone-500">—</span>;
        }
        const entityPath = contractLinkedEntityDetailPath(r.entityType, r.entityId);
        if (entityPath) {
          return (
            <Link
              to={entityPath}
              onClick={(e) => e.stopPropagation()}
              className="text-xs font-medium text-primary hover:underline"
            >
              {r.entityType}
              {r.entityId != null ? ` #${r.entityId}` : ""}
            </Link>
          );
        }
        return (
          <span className="text-xs text-stone-700">
            {r.entityType}
            {r.entityId != null ? ` #${r.entityId}` : ""}
          </span>
        );
      },
    },
    {
      id: "period",
      header: "Period",
      sortable: true,
      sortValue: (r) => r.contractStartDate ?? "",
      cell: (r) => (
        <span className="whitespace-nowrap text-xs text-stone-600">
          {formatDateOnly(r.contractStartDate)} → {formatDateOnly(r.contractEndDate)}
        </span>
      ),
    },
    {
      id: "billing",
      header: "Billing",
      sortable: true,
      sortValue: (r) => String(r.billingCycle ?? ""),
      cell: (r) => (
        <span className="text-xs text-stone-700">{formatOptional(String(r.billingCycle ?? ""))}</span>
      ),
    },
    {
      id: "rent",
      header: "Rent (THB)",
      sortable: true,
      sortValue: (r) => r.agreedPaymentAmountThb ?? 0,
      cell: (r) => (
        <span className="whitespace-nowrap text-xs tabular-nums text-stone-700">
          {formatAgreedPriceThb(r.agreedPaymentAmountThb)}
        </span>
      ),
    },
    {
      id: "updatedAt",
      header: "Updated",
      sortable: true,
      sortValue: (r) => r.updatedAt ?? "",
      cell: (r) => (
        <span className="whitespace-nowrap text-xs text-stone-600">{formatDateOnly(r.updatedAt)}</span>
      ),
    },
    {
      id: "actions",
      header: "",
      className: "w-28 text-right",
      cell: (r) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <Link
            to={lilyRentalContractAdminDetailPath(r.id)}
            onClick={(e) => e.stopPropagation()}
            className="text-xs font-medium text-primary hover:underline"
          >
            Open
          </Link>
        </div>
      ),
    },
  ];

  if (customerId === undefined) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-8 text-center text-stone-600">
        Invalid user id.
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

  if (customerQuery.isError || !customer || customer.id == null) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-8 text-center text-stone-600">
        User not found.
      </div>
    );
  }

  const cidNum = customer.id;
  const title = displayTitleForCustomer(customer, cidNum);
  const personName = fullPersonName(customer);
  const username = formatOptional(customer.username);
  const email = formatOptional(customer.userEmail);

  const docEntityId = userDocumentEntityId(customer);
  const serviceRows = serviceContractsQ.data?.items ?? [];
  const serviceMeta = serviceContractsQ.data?.meta;
  const serviceTotalPages = Math.max(1, Number(serviceMeta?.totalPages ?? 1));
  const serviceTotalCount = Number(serviceMeta?.totalElements ?? serviceRows.length);
  const rentalRows = rentalContractsQ.data?.items ?? [];
  const rentalMeta = rentalContractsQ.data?.meta;
  const rentalTotalPages = Math.max(1, Number(rentalMeta?.totalPages ?? 1));
  const rentalTotalCount = Number(rentalMeta?.totalElements ?? rentalRows.length);
  const hasLilyUserForContracts = customer.userId != null && customer.userId > 0;
  const showCustomerRecord = isCustomerOrganizationRole(customer.roleName);
  const lilyUserIdForActions =
    customer.userId != null && customer.userId > 0
      ? customer.userId
      : customer.userAccountId != null && customer.userAccountId > 0
        ? customer.userAccountId
        : cidNum;

  const tabsTriggerCls =
    "rounded-md px-3 py-1.5 text-sm font-medium text-stone-700 transition-colors hover:bg-white/80 hover:text-stone-900 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm";

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Users", to: "/home?module=tenants" },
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
          <div className="flex flex-wrap items-center gap-2">
            <RequirePermission code="tenants.customer.update">
              <Button
                type="button"
                variant="outline"
                className="border-sky-500/50 text-sky-700 hover:bg-sky-50 hover:text-sky-800"
                onClick={() => setCredentialsOpen(true)}
              >
                <Mail className="size-4" />
                Change email &amp; username
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-violet-500/50 text-violet-700 hover:bg-violet-50 hover:text-violet-800"
                onClick={() => setChangeRoleOpen(true)}
              >
                <UserCog className="size-4" />
                Change role
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-teal-500/50 text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                onClick={() => setVerifyOtpOpen(true)}
              >
                <ShieldCheck className="size-4" />
                Mark OTP verified
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-primary/50 text-primary hover:bg-primary/10 hover:text-primary"
                asChild
              >
                <Link to={`/profile/${lilyUserIdForActions}`}>
                  <UserRound className="size-4" />
                  Manage profile
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-primary/50 text-primary hover:bg-primary/10 hover:text-primary"
                onClick={() => setEditOpen(true)}
              >
                <Pencil className="size-4" />
                Edit
              </Button>
            </RequirePermission>
            <RequirePermission code="tenants.customer.delete">
              <Button
                type="button"
                variant="outline"
                className="border-destructive/50 text-destructive hover:bg-destructive/10"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="size-4" />
                Delete
              </Button>
            </RequirePermission>
          </div>
        }
      />

      <Tabs defaultValue="profile">
        <TabsList className="inline-flex h-auto justify-start gap-1 rounded-lg border border-stone-200 bg-stone-50 p-1">
          <TabsTrigger value="profile" className={tabsTriggerCls}>
            Profile
          </TabsTrigger>
          <TabsTrigger value="documents" className={tabsTriggerCls}>
            Documents
          </TabsTrigger>
          <TabsTrigger value="bookings" className={tabsTriggerCls}>
            Bookings
          </TabsTrigger>
          <TabsTrigger value="service-agreements" className={tabsTriggerCls}>
            Service Agreements
          </TabsTrigger>
          <TabsTrigger value="rental-contracts" className={tabsTriggerCls}>
            Rental Contracts
          </TabsTrigger>
          <TabsTrigger value="invoices" className={tabsTriggerCls}>
            Invoices
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-6 space-y-6 focus-visible:ring-0">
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
            <DetailRow label="Member record id" value={`#${cidNum}`} mono />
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

          {showCustomerRecord ? (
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
              <DetailRow
                label="Preferred language"
                value={languageLabel(customer.preferredLanguage)}
              />
              <DetailRow label="Phone" value={formatOptional(customer.phone)} />
              <DetailRow label="Nationality" value={formatOptional(customer.nationality)} />
              <DetailRow label="Tax ID" value={formatOptional(customer.taxId)} mono />
              <DetailRow
                label="Address"
                value={
                  customer.address?.trim() ? (
                    <span className="whitespace-pre-wrap font-normal">
                      {customer.address.trim()}
                    </span>
                  ) : (
                    "—"
                  )
                }
                spanFull
              />
            </ProfileSection>
          ) : null}
        </TabsContent>

        <TabsContent value="documents" className="mt-6 focus-visible:ring-0">
          {docEntityId == null ? (
            <div className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
              <EmptyState
                icon={FileText}
                title="Documents need a Lily user link"
                description="Link this member to a Lily user account (user id / account id) to attach USER_DOCUMENT files."
              />
            </div>
          ) : (
            <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
              <DocumentManager
                entityType="USER_DOCUMENT"
                entityId={docEntityId}
                title="User documents"
                uploadedBy={documentUploadedBy}
                paginationPageParam="userDocPage"
                paginationPageSizeParam="userDocPageSize"
              />
            </div>
          )}
        </TabsContent>

        <TabsContent value="bookings" className="mt-6 focus-visible:ring-0">
          <CustomerBookingsTabPanel customerUserId={lilyUserIdForActions} customerName={title} />
        </TabsContent>

        <TabsContent value="service-agreements" className="mt-6 focus-visible:ring-0">
          {!hasLilyUserForContracts ? (
            <div className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
              <EmptyState
                icon={FileText}
                title="Service agreements need a Lily user id"
                description="Link this member to a Lily user (profile shows “Lily user id”) so service contracts can be listed and created."
              />
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" className="gap-2" asChild>
                  <Link to={`/contracts/new?customerUserId=${customer.userId}`}>
                    <Plus className="size-4" />
                    New service contract
                  </Link>
                </Button>
              </div>

              {serviceContractsQ.isError ? (
                <div className="rounded-lg border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900">
                  Could not load service contracts. Try again shortly.
                </div>
              ) : (
                <ServerPagedTable
                  columns={serviceColumns}
                  rows={serviceRows}
                  getRowKey={(r) => String(r.id)}
                  pageNumber={page}
                  pageSize={pageSize}
                  totalPages={serviceTotalPages}
                  totalCount={serviceTotalCount}
                  onPageChange={setPage}
                  onPageSizeChange={setPageSize}
                  isLoading={serviceContractsQ.isFetching}
                  onRowClick={(r) => {
                    navigate(lilyServiceContractAdminDetailPath(r.id));
                  }}
                  getRowAriaLabel={(r) => `Open service contract ${r.id}`}
                  empty={
                    <EmptyState
                      icon={FileText}
                      title="No service contracts"
                      description="Create a Lily service contract for this user or check another organization."
                      className="rounded-lg border border-stone-200 bg-white py-12"
                    />
                  }
                />
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="rental-contracts" className="mt-6 focus-visible:ring-0">
          {!hasLilyUserForContracts ? (
            <div className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
              <EmptyState
                icon={FileText}
                title="Rental contracts need a Lily user id"
                description="Link this member to a Lily user (profile shows “Lily user id”) so rental contracts can be listed and created."
              />
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" className="gap-2" asChild>
                  <Link to={`/rental-service/new?customerUserId=${customer.userId}`}>
                    <Plus className="size-4" />
                    New rental contract
                  </Link>
                </Button>
              </div>

              {rentalContractsQ.isError ? (
                <div className="rounded-lg border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900">
                  Could not load rental contracts. Try again shortly.
                </div>
              ) : (
                <ServerPagedTable
                  columns={rentalColumns}
                  rows={rentalRows}
                  getRowKey={(r) => String(r.id)}
                  pageNumber={rentalPage}
                  pageSize={rentalPageSize}
                  totalPages={rentalTotalPages}
                  totalCount={rentalTotalCount}
                  onPageChange={setRentalPage}
                  onPageSizeChange={setRentalPageSize}
                  isLoading={rentalContractsQ.isFetching}
                  onRowClick={(r) => {
                    navigate(lilyRentalContractAdminDetailPath(r.id));
                  }}
                  getRowAriaLabel={(r) => `Open rental contract ${r.id}`}
                  empty={
                    <EmptyState
                      icon={FileText}
                      title="No rental contracts"
                      description="Create a rental contract for this user or check another organization."
                      className="rounded-lg border border-stone-200 bg-white py-12"
                    />
                  }
                />
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="invoices" className="mt-6 focus-visible:ring-0">
          <CustomerInvoicesTabPanel customerUserId={lilyUserIdForActions} customerName={title} />
        </TabsContent>
      </Tabs>

      <CustomerEditDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        customer={customer}
      />

      <ChangeUserRoleDialog
        open={changeRoleOpen}
        onOpenChange={setChangeRoleOpen}
        customer={customer}
      />

      <ChangeUserCredentialsDialog
        open={credentialsOpen}
        onOpenChange={setCredentialsOpen}
        userId={lilyUserIdForActions}
        currentEmail={customer.userEmail?.trim() ?? ""}
        currentUsername={customer.username?.trim() ?? ""}
      />

      <ConfirmAlertDialog
        open={verifyOtpOpen}
        onOpenChange={setVerifyOtpOpen}
        title="Mark OTP as verified?"
        description={`Mark "${title}" as OTP-verified in SSO? They will be treated as verified without entering an OTP.`}
        confirmLabel="Mark verified"
        pending={verifyOtp.isPending}
        onConfirm={async () => {
          await verifyOtp.mutateAsync(lilyUserIdForActions);
          setVerifyOtpOpen(false);
        }}
      />

      <ConfirmAlertDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete user?"
        description={`Remove "${displayTitleForCustomer(customer, cidNum)}"? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        pending={deleteCustomer.isPending}
        onConfirm={async () => {
          await deleteCustomer.mutateAsync(cidNum);
          navigate("/tenants");
        }}
      />
    </div>
  );
}
