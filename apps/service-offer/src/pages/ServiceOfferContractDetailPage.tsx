import { usePermissionAuthorization } from "@repo/admin-access";
import {
  createContractApis,
  MaintenanceRequestFeeTypeCombobox,
  useDuplicateServiceContractMutation,
  useDeleteServiceContractMutation,
  useFrmFormQuery,
  useServiceContractQuery,
  useUpdateServiceContractMutation,
  serviceContractTermLabel,
  type FrmInputDto,
  type ServiceContractDto,
  type ServiceContractPaymentTerm,
} from "@repo/contract";
import {
  Button,
  ConfirmAlertModal,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorState,
  Input,
  RichTextAnswerDisplay,
  showToast,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui";
import { useQueries, useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Copy, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { DocumentManager } from "@repo/document-manager";
import { NoteManager } from "@repo/note-manager";
import { getAccessToken, readSessionFromCookies } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { PageHeader } from "@service-offer/components/PageHeader";
import {
  taxInvoiceListFiltersForContract,
  taxInvoiceNewSearchParams,
} from "@service-offer/features/contracts/tax-invoice-contract-link";
import { getLilyUserById } from "@service-offer/shared/api/lily-users-api";
import { getLilyOrganizationById } from "@service-offer/shared/api/lily-organization-api";
import { svoGetById } from "@service-offer/shared/api/svo-lily-api";
import {
  postTaxInvoicesPageable,
  type TaxInvoiceListItem,
} from "@service-offer/shared/api/lily-billing-tax-invoices";
import type { LilyUserDto } from "@service-offer/shared/types/lily-user.types";
import {
  displayAdditionalAnswerLine,
  downloadContractAdditionalFormPdf,
  previewContractAdditionalFormPdf,
} from "@service-offer/lib/service-contract-additional-form-pdf-html";
import {
  adminContractEntityDetailPath,
  adminOrganizationDetailPath,
  adminServiceOfferDetailPath,
  adminTenantCustomerDetailPath,
} from "@service-offer/shared/lib/admin-detail-paths";
import {
  fetchServiceContractLinkedEntityDetail,
  isKnownServiceContractEntityType,
  type ServiceContractLinkedEntityDetail,
} from "@service-offer/shared/lib/service-contract-linked-entity";
import { cn } from "@service-offer/lib/cn";

function parseId(param: string | undefined): number | undefined {
  if (param == null || param === "") return undefined;
  const n = Number(param);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return n;
}

/** Lily RBAC codes for contract detail actions (`seed/permissions.json`). */
const CA = {
  contractRead: "contract-agreement.service-contract.read",
  contractUpdate: "contract-agreement.service-contract.update",
  contractDuplicate: "contract-agreement.service-contract.duplicate",
  contractDelete: "contract-agreement.service-contract.delete",
  tenantCustomerRead: "tenants.customer.read",
  orgViewPlaceholder: "organizations.view.placeholder",
  serviceOfferRead: "service-offer.service-offer.read",
  billingInvoiceList: "billing.invoice.list",
} as const;

const thb = new Intl.NumberFormat("en-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 0,
});

function formatOptional(value: string | null | undefined): string {
  const t = (value ?? "").trim();
  return t || "—";
}

function formatPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value}%`;
}

function displayLilyUserName(user: LilyUserDto): string {
  const first = (user.firstName ?? "").trim();
  const last = (user.lastName ?? "").trim();
  const full = `${first} ${last}`.trim();
  if (full) return full;
  if (user.username?.trim()) return user.username.trim();
  if (user.email?.trim()) return user.email.trim();
  return `User #${user.id}`;
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-border py-3 last:border-b-0 sm:grid sm:grid-cols-[minmax(140px,200px)_1fr] sm:gap-4">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-foreground sm:mt-0">{value}</dd>
    </div>
  );
}

function paymentDueDayLabel(c: ServiceContractDto): string {
  if (String(c.billingCycle) === "CUSTOM") {
    return "—";
  }
  const d = c.invoiceDueDayOfMonth;
  if (d != null && Number.isFinite(d) && d >= 1 && d <= 31) {
    return `Day ${d} of each billing cycle`;
  }
  if (c.invoiceDueDate?.trim()) {
    return c.invoiceDueDate;
  }
  return "—";
}

function groupPaymentTermsByService(
  terms: ServiceContractPaymentTerm[],
): Map<number | "other", ServiceContractPaymentTerm[]> {
  const map = new Map<number | "other", ServiceContractPaymentTerm[]>();
  for (const t of terms) {
    const key =
      t.serviceOfferId != null && t.serviceOfferId > 0 ? t.serviceOfferId : "other";
    const list = map.get(key) ?? [];
    list.push(t);
    map.set(key, list);
  }
  return map;
}

function formatAgreedPaymentAmountDisplay(c: ServiceContractDto): string {
  const raw = c.agreedPaymentAmountThb;
  if (raw == null) return "—";
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return "—";
  const cycle = String(c.billingCycle ?? "").trim();
  const cycleNote =
    cycle && cycle !== "CUSTOM"
      ? ` (${humanizeBillingCycleForTerms(cycle)} billing cycle)`
      : cycle === "CUSTOM"
        ? " (custom milestones)"
        : "";
  return `${thb.format(n)}${cycleNote}`;
}

function formatSecurityDepositDisplay(c: ServiceContractDto): string {
  const raw = c.securityDepositThb;
  if (raw == null) return "—";
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return "—";
  return thb.format(n);
}

function humanizeBillingCycleForTerms(raw: string): string {
  return raw
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function contractTermsLines(c: ServiceContractDto): { label: string; value: string }[] {
  const lines: { label: string; value: string }[] = [
    { label: "Contract id", value: `#${c.id}` },
    { label: "Period", value: `${c.contractStartDate} → ${c.contractEndDate}` },
    {
      label: "Contract term",
      value: serviceContractTermLabel(c.contractTermMonths),
    },
    { label: "Payment due day", value: paymentDueDayLabel(c) },
    { label: "Billing cycle", value: String(c.billingCycle) },
    {
      label: "Agreed payment amount",
      value: formatAgreedPaymentAmountDisplay(c),
    },
    {
      label: "Security deposit",
      value: formatSecurityDepositDisplay(c),
    },
    { label: "Renewable", value: c.renew ? "Yes" : "No" },
    {
      label: "Cancellation notice (days)",
      value: String(c.cancellationNoticePeriod),
    },
    {
      label: "Additional form",
      value: c.additionalFormId != null ? `Form #${c.additionalFormId}` : "—",
    },
  ];
  if (c.createdAt?.trim()) {
    lines.push({ label: "Created at", value: c.createdAt });
  }
  if (c.updatedAt?.trim()) {
    lines.push({ label: "Updated at", value: c.updatedAt });
  }
  return lines;
}

function DetailCard({
  title,
  description,
  detailLink,
  headerAction,
  isLoading,
  error,
  onRetry,
  children,
}: {
  title: string;
  description?: string;
  detailLink?: { to: string; label?: string } | null;
  headerAction?: ReactNode;
  isLoading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-border bg-background p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          {description ? (
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {headerAction ?? (detailLink ? (
          <Link
            to={detailLink.to}
            className="shrink-0 text-xs font-medium text-primary hover:underline"
          >
            {detailLink.label ?? "View detail"}
          </Link>
        ) : null)}
      </div>
      <div className="mt-3">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-4 w-2/5" />
          </div>
        ) : error ? (
          <div className="space-y-2">
            <p className="text-sm text-destructive">{error.message}</p>
            {onRetry ? (
              <Button variant="outline" size="sm" onClick={() => void onRetry()}>
                Retry
              </Button>
            ) : null}
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

function StatLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 border-b border-border/60 py-2 last:border-b-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="min-w-0 break-words text-sm text-foreground sm:text-right">{value}</span>
    </div>
  );
}

function LinkedEntityBody({ linked }: { linked: ServiceContractLinkedEntityDetail }) {
  switch (linked.entityType) {
    case "PROJECT":
      return (
        <>
          <p className="text-base font-medium text-foreground">
            {formatOptional(linked.detail.name)}
          </p>
          <StatLine label="City" value={formatOptional(linked.detail.cityName)} />
          <StatLine label="Timezone" value={formatOptional(linked.detail.timezone)} />
          <StatLine label="Status" value={formatOptional(linked.detail.status)} />
          <StatLine label="Project id" value={String(linked.detail.id)} />
        </>
      );
    case "BUILDING":
      return (
        <>
          <p className="text-base font-medium text-foreground">
            {formatOptional(linked.detail.name)}
          </p>
          <StatLine label="Code" value={formatOptional(linked.detail.code)} />
          <StatLine label="Project" value={formatOptional(linked.detail.projectName)} />
          <StatLine
            label="Address"
            value={
              [linked.detail.addressLine1, linked.detail.addressLine2]
                .filter(Boolean)
                .join(", ") || "—"
            }
          />
          <StatLine label="Status" value={formatOptional(linked.detail.status)} />
          <StatLine label="Building id" value={String(linked.detail.id)} />
        </>
      );
    case "FLOOR":
      return (
        <>
          <p className="text-base font-medium text-foreground">
            {formatOptional(linked.detail.displayName)}
          </p>
          <StatLine label="Building" value={formatOptional(linked.detail.buildingCode)} />
          <StatLine
            label="Floor #"
            value={
              linked.detail.floorNumber != null
                ? String(linked.detail.floorNumber)
                : "—"
            }
          />
          <StatLine label="Status" value={formatOptional(linked.detail.status)} />
          <StatLine label="Floor id" value={String(linked.detail.id)} />
        </>
      );
    case "UNIT":
      return (
        <>
          <p className="text-base font-medium text-foreground">
            {formatOptional(linked.detail.name)}
          </p>
          <StatLine label="Code" value={formatOptional(linked.detail.code)} />
          <StatLine label="Floor" value={formatOptional(linked.detail.floorDisplayName)} />
          <StatLine
            label="Area (m²)"
            value={
              linked.detail.totalAreaSqm != null
                ? String(linked.detail.totalAreaSqm)
                : "—"
            }
          />
          <StatLine label="Status" value={formatOptional(linked.detail.status)} />
          <StatLine label="Unit id" value={String(linked.detail.id)} />
        </>
      );
    case "CUSTOMER_BOOKING":
      return (
        <>
          <p className="text-base font-medium text-foreground">
            {formatOptional(linked.detail.bookingReference)}
          </p>
          <StatLine label="Unit" value={formatOptional(linked.detail.unitName)} />
          <StatLine label="Customer" value={formatOptional(linked.detail.customerName)} />
          <StatLine label="Email" value={formatOptional(linked.detail.customerEmail)} />
          <StatLine label="Booking date" value={formatOptional(linked.detail.bookingDate)} />
          <StatLine label="Status" value={formatOptional(linked.detail.status)} />
          <StatLine
            label="Total"
            value={
              linked.detail.totalPrice != null
                ? `${thb.format(linked.detail.totalPrice)}${linked.detail.currencyCode ? ` ${linked.detail.currencyCode}` : ""}`
                : "—"
            }
          />
          <StatLine label="Booking id" value={String(linked.detail.id)} />
        </>
      );
    case "SERVICE_OFFER":
      return (
        <>
          <p className="text-base font-medium text-foreground">
            {formatOptional(linked.detail.serviceName)}
          </p>
          <StatLine label="Code" value={formatOptional(linked.detail.serviceCode)} />
          <StatLine label="Price" value={thb.format(linked.detail.standardPriceThb)} />
          <StatLine label="Billing" value={String(linked.detail.billingCycle)} />
          <StatLine label="Status" value={String(linked.detail.status)} />
          <StatLine label="Offer id" value={String(linked.detail.id)} />
        </>
      );
    default:
      return null;
  }
}

function renderAdditionalFormAnswer(
  input: FrmInputDto,
  rawValue: string | null | undefined,
): ReactNode {
  if (input.inputType === "textarea") {
    return <RichTextAnswerDisplay content={rawValue} mode="rich" />;
  }
  return (
    <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
      {displayAdditionalAnswerLine(input, rawValue)}
    </p>
  );
}

export type ServiceOfferContractDetailPageProps = {
  /** When set (e.g. list dialog), use instead of the route param. */
  contractId?: number;
  /** Hide shell navigation; use onClose / onDeleted / onEdit instead of leaving the page. */
  embedded?: boolean;
  onClose?: () => void;
  onDeleted?: () => void;
  onEdit?: (contractId: number) => void;
  onDuplicated?: (contractId: number) => void;
};

export function ServiceOfferContractDetailPage({
  contractId: contractIdProp,
  embedded = false,
  onClose,
  onDeleted,
  onEdit,
  onDuplicated,
}: ServiceOfferContractDetailPageProps = {}) {
  const { serviceId: serviceIdParam, contractId: contractIdParam } = useParams<{
    serviceId?: string;
    contractId: string;
  }>();
  const serviceOfferId = parseId(serviceIdParam);
  const contractId = contractIdProp ?? parseId(contractIdParam);

  const { hasPermission, hasSomePermission, isLoading: permsLoading } =
    usePermissionAuthorization();
  const canReadContract = !permsLoading && hasPermission(CA.contractRead);
  const canOpenLinkedProperty = !permsLoading &&
    hasSomePermission([CA.contractRead, CA.contractDuplicate]);
  const canSeeTenantCustomer = !permsLoading && hasPermission(CA.tenantCustomerRead);
  const canSeeOrg = !permsLoading && hasPermission(CA.orgViewPlaceholder);
  const canSeeServiceCatalog = !permsLoading && hasPermission(CA.serviceOfferRead);
  const apis = useMemo(() => createContractApis(), []);
  const navigate = useNavigate();
  const duplicateMut = useDuplicateServiceContractMutation(apis);
  const deleteMut = useDeleteServiceContractMutation(apis);
  const updateMut = useUpdateServiceContractMutation(apis);
  const [duplicateConfirmOpen, setDuplicateConfirmOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(false);
  const [feeEditOpen, setFeeEditOpen] = useState(false);
  const [editingFeeIndex, setEditingFeeIndex] = useState<number | null>(null);
  const [editingFeeTypeName, setEditingFeeTypeName] = useState("");
  const [customerFeeDraft, setCustomerFeeDraft] = useState("");
  const [ownerFeeDraft, setOwnerFeeDraft] = useState("");
  const [feeCreateOpen, setFeeCreateOpen] = useState(false);
  const [newFeeTypeId, setNewFeeTypeId] = useState<number | null>(null);
  const [newFeeTypeName, setNewFeeTypeName] = useState("");
  const [newCustomerFeeDraft, setNewCustomerFeeDraft] = useState("0");
  const [newOwnerFeeDraft, setNewOwnerFeeDraft] = useState("100");
  const [isRecordingCustomerSignature, setIsRecordingCustomerSignature] = useState(false);
  const contractQ = useServiceContractQuery(apis, contractId);
  const contract = contractQ.data;
  const additionalFormId = contract?.additionalFormId ?? null;
  const frmQ = useFrmFormQuery(apis, additionalFormId);

  const sortedAdditionalFormInputs = useMemo(() => {
    const inputs = frmQ.data?.inputs;
    if (!inputs?.length) return [];
    return [...inputs].sort((a, b) => a.displayOrder - b.displayOrder);
  }, [frmQ.data?.inputs]);

  const canExportAdditionalFormPdf =
    contract != null &&
    contract.additionalFormId != null &&
    sortedAdditionalFormInputs.length > 0 &&
    !frmQ.isLoading;

  const onPreviewAdditionalFormPdf = async () => {
    const c = contractQ.data;
    if (!c || !canExportAdditionalFormPdf || contractId == null) return;
    try {
      await previewContractAdditionalFormPdf(apis, contractId);
    } catch (e: unknown) {
      showToast.error({
        title: "Could not preview PDF",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    }
  };

  const onDownloadAdditionalFormPdf = async () => {
    const c = contractQ.data;
    if (!c || !canExportAdditionalFormPdf || contractId == null) return;
    try {
      await downloadContractAdditionalFormPdf(apis, contractId);
    } catch (e: unknown) {
      showToast.error({
        title: "Could not download PDF",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    }
  };

  const bundledOfferIds = useMemo(() => {
    if (contract == null) return [];
    const fromMulti = Array.isArray(contract.serviceIds)
      ? contract.serviceIds.filter((id) => id > 0)
      : [];
    if (fromMulti.length > 0) return fromMulti;
    if (contract.serviceId != null && contract.serviceId > 0) return [contract.serviceId];
    if (serviceOfferId != null) return [serviceOfferId];
    return [];
  }, [contract, serviceOfferId]);

  const effectiveServiceOfferId = useMemo(() => {
    if (serviceOfferId != null) return serviceOfferId;
    return bundledOfferIds[0];
  }, [serviceOfferId, bundledOfferIds]);

  const canListInvoices = !permsLoading && hasPermission(CA.billingInvoiceList);

  const documentUploadedBy = useMemo(() => {
    const u = readSessionFromCookies()?.user;
    return u?.name?.trim() || u?.email?.trim() || "";
  }, []);

  const invoiceFilters = useMemo(
    () =>
      contract != null && effectiveServiceOfferId != null
        ? taxInvoiceListFiltersForContract(contract, bundledOfferIds, effectiveServiceOfferId)
        : [],
    [contract, bundledOfferIds, effectiveServiceOfferId],
  );

  const invoicesQ = useQuery({
    queryKey: ["lily", "billing", "tax-invoices", "contract", contractId, invoiceFilters] as const,
    queryFn: async () => {
      const lists = await Promise.all(
        invoiceFilters.map((filter) =>
          postTaxInvoicesPageable({
            pageNumber: 1,
            pageSize: 100,
            sortBy: "documentDate",
            sortOrder: "DESC",
            filter,
          }).then((r) => r.data),
        ),
      );
      const byId = new Map<number, TaxInvoiceListItem>();
      for (const rows of lists) {
        for (const row of rows) {
          byId.set(row.id, row);
        }
      }
      return Array.from(byId.values()).sort((a, b) => {
        const da = a.documentDate ?? "";
        const db = b.documentDate ?? "";
        return db.localeCompare(da);
      });
    },
    enabled: contractId != null && canListInvoices && invoiceFilters.length > 0 && contract != null,
  });

  const repaymentScheduleQ = useQuery({
    queryKey: ["lily", "service-contract", contractId, "repayment-schedules"] as const,
    queryFn: async () => {
      if (contractId == null) return [];
      try {
        return await apis.getContractRepaymentSchedules(contractId);
      } catch {
        return contractQ.data?.repaymentSchedule ?? [];
      }
    },
    enabled: contractId != null,
  });

  const effectiveRepaymentSchedules = useMemo(() => {
    if (repaymentScheduleQ.data && repaymentScheduleQ.data.length > 0) {
      return repaymentScheduleQ.data;
    }
    return contractQ.data?.repaymentSchedule ?? [];
  }, [repaymentScheduleQ.data, contractQ.data?.repaymentSchedule]);

  const serviceBriefQueries = useQueries({
    queries: bundledOfferIds.map((id) => ({
      queryKey: ["lily", "svo", "contract-offer-brief", id] as const,
      queryFn: () => svoGetById(id),
      enabled: contract != null && id > 0,
    })),
  });

  const anyBriefLoading = serviceBriefQueries.some((q) => q.isLoading);
  const firstBriefError = serviceBriefQueries.find((q) => q.error != null)?.error ?? null;

  const customerUserQ = useQuery({
    queryKey: ["lily", "user", contract?.customerUserId],
    queryFn: () => getLilyUserById(contract!.customerUserId),
    enabled: contract != null,
  });

  const orgQ = useQuery({
    queryKey: ["lily", "organization", contract?.organizationId],
    queryFn: () => getLilyOrganizationById(contract!.organizationId!),
    enabled: contract != null && contract.organizationId != null && contract.organizationId > 0,
  });

  const linkedEntityQ = useQuery({
    queryKey: ["service-contract-linked-entity", contract?.entityType, contract?.entityId],
    queryFn: () =>
      fetchServiceContractLinkedEntityDetail(contract!.entityType, contract!.entityId!),
    enabled:
      contract != null &&
      contract.entityId != null &&
      contract.entityId > 0 &&
      isKnownServiceContractEntityType(contract.entityType),
  });

  if (contractId === undefined) {
    return (
      <div className=" space-y-4 p-4 sm:p-6">
        {!embedded ? (
          <PageHeader
            breadcrumbs={[
              { label: "Contracts & agreements", to: "/contracts" },
              { label: "Invalid link" },
            ]}
            title="Invalid contract link"
          />
        ) : null}
        <ErrorState
          variant="muted"
          title="Bad URL"
          description="Missing contract id."
        >
          {embedded && onClose ? (
            <Button variant="outline" size="sm" type="button" onClick={onClose}>
              Close
            </Button>
          ) : null}
        </ErrorState>
      </div>
    );
  }

  const taxParams =
    contractQ.data != null
      ? taxInvoiceNewSearchParams(contractQ.data)
      : "";

  const editPath =
    contractId != null ? `/contracts/${contractId}/edit` : null;
  const additionalFormEditPath =
    editPath != null && additionalFormId != null
      ? `${editPath}#additional-form-answers`
      : editPath;
  const canEditContract =
    editPath != null && !permsLoading && hasPermission(CA.contractUpdate);
  const canDeleteContract =
    contractId != null && !permsLoading && hasPermission(CA.contractDelete);

  const markCustomerSigned = async () => {
    if (contractId == null || contractQ.data?.customerSigned) return;
    setIsRecordingCustomerSignature(true);
    try {
      await apis.markContractCustomerSigned(contractId);
      showToast.success({
        title: "Customer signature recorded",
        description: "The repayment schedule has been generated; invoices will be issued automatically on billing dates.",
      });
      await Promise.all([contractQ.refetch(), repaymentScheduleQ.refetch()]);
    } catch (e: unknown) {
      showToast.error({
        title: "Could not record customer signature",
        description: e instanceof Error ? e.message : "Unknown error.",
      });
    } finally {
      setIsRecordingCustomerSignature(false);
    }
  };

  const openFeeEditor = (index: number) => {
    const row = contractQ.data?.maintenanceRequestFees?.[index];
    if (!row) return;
    setEditingFeeIndex(index);
    setEditingFeeTypeName(
      formatOptional(row.feeTypeName) !== "—"
        ? formatOptional(row.feeTypeName)
        : row.feeTypeId != null
          ? `Type #${row.feeTypeId}`
          : "Maintenance request type",
    );
    setCustomerFeeDraft(String(row.customerFeePercentage ?? 0));
    setOwnerFeeDraft(String(row.ownerFeePercentage ?? 0));
    setFeeEditOpen(true);
  };

  const closeFeeEditor = () => {
    setFeeEditOpen(false);
    setEditingFeeIndex(null);
    setEditingFeeTypeName("");
    setCustomerFeeDraft("");
    setOwnerFeeDraft("");
  };

  const closeFeeCreator = () => {
    setFeeCreateOpen(false);
    setNewFeeTypeId(null);
    setNewFeeTypeName("");
    setNewCustomerFeeDraft("0");
    setNewOwnerFeeDraft("100");
  };

  const persistMaintenanceFees = async (
    nextFees: Array<{
      feeTypeId: number;
      customerFeePercentage: number;
      ownerFeePercentage: number;
    }>,
    successTitle: string,
  ) => {
    const c = contractQ.data;
    if (c == null || contractId == null) return;

    if (nextFees.some((row) => !Number.isFinite(row.feeTypeId) || row.feeTypeId < 1)) {
      showToast.error({ title: "Could not save fees", description: "One or more fee rows are missing request type." });
      return;
    }

    try {
      await updateMut.mutateAsync({
        id: contractId,
        body: {
          customerUserId: c.customerUserId,
          serviceIds: c.serviceIds,
          serviceId: c.serviceId,
          entityType: c.entityType,
          entityId: c.entityId,
          contractStartDate: c.contractStartDate,
          contractEndDate: c.contractEndDate,
          ...(c.billingCycle !== "CUSTOM" && c.invoiceDueDayOfMonth != null
            ? { invoiceDueDayOfMonth: c.invoiceDueDayOfMonth }
            : {}),
          renew: c.renew,
          billingCycle: c.billingCycle,
          cancellationNoticePeriod: c.cancellationNoticePeriod,
          additionalFormId: c.additionalFormId,
          additionalFormValues: (c.additionalFormValues ?? [])
            .filter((v) => v.inputId != null)
            .map((v) => ({ inputId: Number(v.inputId), value: v.valueText ?? null })),
          maintenanceRequestFees: nextFees,
        },
      });
      showToast.success({ title: successTitle });
      void contractQ.refetch();
    } catch (e: unknown) {
      showToast.error({
        title: "Could not update maintenance fees",
        description: e instanceof Error ? e.message : "Unknown error.",
      });
    }
  };

  const saveFeeEditor = async () => {
    const c = contractQ.data;
    if (c == null || contractId == null || editingFeeIndex == null) return;

    const customer = Number(customerFeeDraft);
    const owner = Number(ownerFeeDraft);
    if (!Number.isFinite(customer) || customer < 0 || customer > 100) {
      showToast.error({ title: "Invalid customer fee", description: "Customer fee must be between 0 and 100." });
      return;
    }
    if (!Number.isFinite(owner) || owner < 0 || owner > 100) {
      showToast.error({ title: "Invalid owner fee", description: "Owner fee must be between 0 and 100." });
      return;
    }
    if (Math.abs(customer + owner - 100) > 0.0001) {
      showToast.error({ title: "Invalid split total", description: "Customer fee + Owner fee must equal 100." });
      return;
    }

    const currentFees = c.maintenanceRequestFees ?? [];
    const target = currentFees[editingFeeIndex];
    if (!target || target.feeTypeId == null) {
      showToast.error({ title: "Could not edit fee", description: "Fee row is missing request type id." });
      return;
    }
    const nextFees = currentFees.map((row, idx) =>
      idx === editingFeeIndex
        ? {
            feeTypeId: Number(target.feeTypeId),
            customerFeePercentage: customer,
            ownerFeePercentage: owner,
          }
        : {
            feeTypeId: Number(row.feeTypeId ?? 0),
            customerFeePercentage: Number(row.customerFeePercentage ?? 0),
            ownerFeePercentage: Number(row.ownerFeePercentage ?? 0),
          },
    );

    await persistMaintenanceFees(nextFees, "Maintenance request fee updated");
    closeFeeEditor();
  };

  const saveNewFee = async () => {
    const c = contractQ.data;
    if (c == null || contractId == null) return;
    if (newFeeTypeId == null || newFeeTypeId < 1) {
      showToast.error({ title: "Select maintenance request type" });
      return;
    }

    const customer = Number(newCustomerFeeDraft);
    const owner = Number(newOwnerFeeDraft);
    if (!Number.isFinite(customer) || customer < 0 || customer > 100) {
      showToast.error({ title: "Invalid customer fee", description: "Customer fee must be between 0 and 100." });
      return;
    }
    if (!Number.isFinite(owner) || owner < 0 || owner > 100) {
      showToast.error({ title: "Invalid owner fee", description: "Owner fee must be between 0 and 100." });
      return;
    }
    if (Math.abs(customer + owner - 100) > 0.0001) {
      showToast.error({ title: "Invalid split total", description: "Customer fee + Owner fee must equal 100." });
      return;
    }

    const currentFees = (c.maintenanceRequestFees ?? []).map((row) => ({
      feeTypeId: Number(row.feeTypeId ?? 0),
      customerFeePercentage: Number(row.customerFeePercentage ?? 0),
      ownerFeePercentage: Number(row.ownerFeePercentage ?? 0),
    }));
    if (currentFees.some((row) => row.feeTypeId === newFeeTypeId)) {
      showToast.error({ title: "Duplicate maintenance request type", description: "Each type can be used only once per contract." });
      return;
    }
    const nextFees = [
      ...currentFees,
      {
        feeTypeId: newFeeTypeId,
        customerFeePercentage: customer,
        ownerFeePercentage: owner,
      },
    ];

    await persistMaintenanceFees(nextFees, "Maintenance request fee added");
    closeFeeCreator();
  };

  const loadedContract = contractQ.data;
  const hasEntity =
    loadedContract != null &&
    loadedContract.entityId != null &&
    loadedContract.entityId > 0 &&
    (loadedContract.entityType ?? "").trim() !== "";
  const entityKnown =
    hasEntity &&
    loadedContract != null &&
    isKnownServiceContractEntityType(loadedContract.entityType);

  const entityDetailPath = adminContractEntityDetailPath(
    loadedContract?.entityType,
    loadedContract?.entityId,
  );
  const entityDetailLink =
    entityDetailPath != null && canOpenLinkedProperty
      ? { to: entityDetailPath, label: "View entity" }
      : null;

  const customerDetailLink =
    canSeeTenantCustomer && contractQ.data != null
      ? {
          to: adminTenantCustomerDetailPath(contractQ.data.customerUserId),
          label: "View customer",
        }
      : null;

  const organizationDetailLink =
    contractQ.data != null &&
    contractQ.data.organizationId != null &&
    contractQ.data.organizationId > 0 &&
    canSeeOrg
      ? {
          to: adminOrganizationDetailPath(contractQ.data.organizationId),
          label: "View organization",
        }
      : null;

  const serviceHeaderDetailLink =
    canSeeServiceCatalog && bundledOfferIds.length >= 1
      ? bundledOfferIds.length === 1
        ? {
            to: adminServiceOfferDetailPath(bundledOfferIds[0]),
            label: "View service",
          }
        : {
            to: adminServiceOfferDetailPath(bundledOfferIds[0]),
            label: "Open first in catalog",
          }
      : null;

  const contractManagementActions = (
    <>
      {embedded ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => onClose?.()}
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Close
        </Button>
      ) : null}
      {canEditContract ? (
        embedded ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => {
              if (contractId != null) onEdit?.(contractId);
            }}
          >
            <Pencil className="size-3.5" aria-hidden />
            Edit
          </Button>
        ) : (
          <Button variant="outline" size="sm" className="gap-1.5" asChild>
            <Link to={editPath!}>
              <Pencil className="size-3.5" aria-hidden />
              Edit
            </Link>
          </Button>
        )
      ) : !permsLoading ? (
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          disabled
          title={
            editPath
              ? "No permission to update service contracts."
              : "No service offer on file for this contract."
          }
        >
          <Pencil className="size-3.5" aria-hidden />
          Edit
        </Button>
      ) : null}
      {contractQ.data && canEditContract ? (
        <Button
          type="button"
          variant={contractQ.data.customerSigned ? "outline" : "default"}
          size="sm"
          className="gap-1.5"
          disabled={contractQ.data.customerSigned || isRecordingCustomerSignature}
          onClick={() => void markCustomerSigned()}
          title={
            contractQ.data.customerSigned
              ? "Customer signature has been recorded."
              : "Record customer sign-off and generate the repayment schedule."
          }
        >
          <CheckCircle2 className="size-3.5" aria-hidden />
          {contractQ.data.customerSigned
            ? "Customer signed"
            : isRecordingCustomerSignature
              ? "Recording signature…"
              : "Customer signed — done"}
        </Button>
      ) : null}
      {contractQ.data && !permsLoading && hasPermission(CA.contractDuplicate) ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          disabled={duplicateMut.isPending}
          onClick={() => setDuplicateConfirmOpen(true)}
        >
          <Copy className="size-3.5" aria-hidden />
          Duplicate
        </Button>
      ) : null}
      {contractQ.data && canDeleteContract ? (
        <Button
          type="button"
          variant="destructive"
          size="sm"
          className="gap-1.5"
          disabled={deleteMut.isPending}
          onClick={() => setPendingDelete(true)}
        >
          <Trash2 className="size-3.5" aria-hidden />
          Delete
        </Button>
      ) : null}
    </>
  );

  const contractPdfActions =
    canExportAdditionalFormPdf && canReadContract ? (
      <>
        <Button type="button" variant="outline" size="sm" onClick={() => void onPreviewAdditionalFormPdf()}>
          Preview PDF
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => void onDownloadAdditionalFormPdf()}>
          Download PDF
        </Button>
      </>
    ) : null;

  return (
    <div className={cn("w-full min-w-0 space-y-6", embedded ? "p-0" : "p-4 sm:p-6")}>
      {!embedded ? (
      <PageHeader
        breadcrumbs={[
          { label: "Contracts & agreements", to: "/contracts" },
          { label: `Contract #${contractId}` },
        ]}
        title={`Contract #${contractId}`}
        description="Read-only Lily service contract. Use the Documents, Notes, and Invoices tabs for files, rich-text notes, and tax invoices (you can create more than one)."
        actions={
          <>
            {contractPdfActions}
            {contractManagementActions}
          </>
        }
      />
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-foreground">
              Contract #{contractId}
            </h2>
            <p className="text-sm text-muted-foreground">
              Documents, notes, and invoices stay on this panel.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {contractPdfActions}
            {contractManagementActions}
          </div>
        </div>
      )}

      {contractQ.isLoading ? (
        <div className="space-y-3 rounded-lg border border-border bg-background p-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ) : contractQ.isError ? (
        <ErrorState
          variant="muted"
          title="Could not load contract"
          description={
            contractQ.error instanceof Error
              ? contractQ.error.message
              : "Unknown error."
          }
        >
          <Button
            variant="outline"
            size="sm"
            onClick={() => void contractQ.refetch()}
          >
            Retry
          </Button>
        </ErrorState>
      ) : contractQ.data ? (
        <Tabs defaultValue="overview" className="w-full min-w-0 space-y-4">
          <TabsList className="inline-flex h-auto w-full max-w-2xl flex-wrap justify-start gap-1 rounded-lg border border-border bg-muted/40 p-1">
            <TabsTrigger
              value="overview"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
            >
              Overview
            </TabsTrigger>
            <TabsTrigger
              value="documents"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
            >
              Documents
            </TabsTrigger>
            <TabsTrigger
              value="notes"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
            >
              Notes
            </TabsTrigger>
            <TabsTrigger
              value="invoices"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
            >
              Invoices
            </TabsTrigger>
            <TabsTrigger
              value="repayment-schedule"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
            >
              Repayment schedule
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-0 w-full min-w-0 space-y-4 focus-visible:ring-0">
          <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2">
            <DetailCard
              title="Customer"
              description="Lily user linked to this contract"
              detailLink={customerDetailLink}
              isLoading={customerUserQ.isLoading}
              error={customerUserQ.error instanceof Error ? customerUserQ.error : null}
              onRetry={() => void customerUserQ.refetch()}
            >
              {customerUserQ.data ? (
                <>
                  <p className="text-base font-medium text-foreground">
                    {displayLilyUserName(customerUserQ.data)}
                  </p>
                  <StatLine label="Email" value={formatOptional(customerUserQ.data.email)} />
                  <StatLine
                    label="Username"
                    value={formatOptional(customerUserQ.data.username)}
                  />
                  <StatLine label="User id" value={String(customerUserQ.data.id)} />
                </>
              ) : null}
            </DetailCard>

            <DetailCard
              title="Organization"
              description="Tenant that owns this contract"
              detailLink={organizationDetailLink}
              isLoading={Boolean(
                contractQ.data.organizationId != null &&
                  contractQ.data.organizationId > 0 &&
                  orgQ.isLoading,
              )}
              error={
                contractQ.data.organizationId != null && contractQ.data.organizationId > 0
                  ? orgQ.error instanceof Error
                    ? orgQ.error
                    : null
                  : null
              }
              onRetry={() => void orgQ.refetch()}
            >
              {contractQ.data.organizationId == null || contractQ.data.organizationId < 1 ? (
                <p className="text-sm text-muted-foreground">
                  No organization id on this contract.
                </p>
              ) : orgQ.data ? (
                <>
                  <p className="text-base font-medium text-foreground">
                    {formatOptional(orgQ.data.name)}
                  </p>
                  <StatLine label="Code" value={formatOptional(orgQ.data.code)} />
                  <StatLine label="Organization id" value={String(orgQ.data.id)} />
                </>
              ) : null}
            </DetailCard>
          </div>

          <DetailCard
            title="Billing"
            description="Recurring charge and due timing for automated invoices."
          >
            <StatLine
              label="Agreed payment amount"
              value={formatAgreedPaymentAmountDisplay(contractQ.data)}
            />
            <StatLine
              label="Billing cycle"
              value={
                humanizeBillingCycleForTerms(String(contractQ.data.billingCycle ?? "")) || "—"
              }
            />
            <StatLine label="Payment due day" value={paymentDueDayLabel(contractQ.data)} />
            <StatLine
              label="Customer signed"
              value={contractQ.data.customerSigned ? "Yes" : "No"}
            />
          </DetailCard>

          <div className="w-full min-w-0">
            <DetailCard
              title={bundledOfferIds.length > 1 ? "Services" : "Service"}
              description={
                formatAgreedPaymentAmountDisplay(contractQ.data) !== "—"
                  ? "Catalog services on this contract; cycle invoices use the agreed payment amount above when set."
                  : "Catalog services included on this contract (billing lines use each service’s price)."
              }
              detailLink={serviceHeaderDetailLink}
              isLoading={anyBriefLoading}
              error={firstBriefError instanceof Error ? firstBriefError : null}
              onRetry={() => void Promise.all(serviceBriefQueries.map((q) => q.refetch()))}
            >
              {bundledOfferIds.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No services linked to this contract.
                </p>
              ) : (
                <div
                  className={cn(
                    "grid w-full gap-4",
                    bundledOfferIds.length === 1 ? "grid-cols-1" : "sm:grid-cols-2 xl:grid-cols-3",
                  )}
                >
                  {serviceBriefQueries.map((q, offerIndex) => {
                    const id = bundledOfferIds[offerIndex];
                    if (q.isError) {
                      return (
                        <div
                          key={id}
                          className="min-w-0 rounded-lg border border-destructive/40 bg-background p-4"
                        >
                          <p className="text-sm text-destructive">Could not load offer #{id}.</p>
                        </div>
                      );
                    }
                    if (!q.data) {
                      return (
                        <Skeleton key={id} className="h-52 min-w-0 w-full rounded-lg" />
                      );
                    }
                    const d = q.data;
                    return (
                      <div
                        key={id}
                        className="flex min-h-0 min-w-0 flex-col rounded-lg border border-border bg-muted/30"
                      >
                        <div className="flex min-w-0 items-center gap-2 border-b border-border bg-background px-3 py-2.5 sm:px-4 sm:py-3">
                          <p
                            className="min-w-0 flex-1 truncate text-base font-semibold leading-none text-foreground"
                            title={d.serviceName}
                          >
                            {d.serviceName}
                          </p>
                          {canSeeServiceCatalog ? (
                            <Link
                              to={adminServiceOfferDetailPath(id)}
                              className="shrink-0 text-xs font-medium text-primary hover:underline"
                            >
                              View in catalog
                            </Link>
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1 px-3 pb-1 pt-2 sm:px-4">
                          <StatLine label="Offer id" value={String(id)} />
                          <StatLine label="Code" value={d.serviceCode} />
                          <StatLine label="Price" value={thb.format(d.standardPriceThb)} />
                          <StatLine label="Billing" value={String(d.billingCycle)} />
                          <StatLine label="Status" value={String(d.status)} />
                          <StatLine label="Unit" value={formatOptional(d.unitOfMeasurement)} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </DetailCard>
          </div>

          <DetailCard
            title="Linked entity"
            detailLink={entityDetailLink}
            description={
              hasEntity
                ? `Type: ${loadedContract?.entityType ?? "—"}`
                : "No entity is linked to this contract."
            }
            isLoading={Boolean(entityKnown && linkedEntityQ.isLoading)}
            error={
              entityKnown
                ? linkedEntityQ.error instanceof Error
                  ? linkedEntityQ.error
                  : null
                : null
            }
            onRetry={() => void linkedEntityQ.refetch()}
          >
            {!hasEntity ? (
              <p className="text-sm text-muted-foreground">—</p>
            ) : !entityKnown ? (
              <>
                <StatLine label="Entity type" value={String(loadedContract?.entityType)} />
                <StatLine label="Entity id" value={String(loadedContract?.entityId)} />
                <p className="pt-2 text-xs text-muted-foreground">
                  Detail lookup is not wired for this entity type.
                </p>
              </>
            ) : linkedEntityQ.data ? (
              <LinkedEntityBody linked={linkedEntityQ.data} />
            ) : null}
          </DetailCard>

          <DetailCard
            title="Maintenance request fees"
            description="Fee split per maintenance request type."
            headerAction={
              canEditContract ? (
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setFeeCreateOpen(true)}
                >
                  <Plus className="size-4" />
                  Add fee
                </Button>
              ) : null
            }
          >
            {(contractQ.data.maintenanceRequestFees ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No maintenance request fee rows.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
                {(contractQ.data.maintenanceRequestFees ?? []).map((row, index) => {
                  const customer = Number(row.customerFeePercentage ?? 0);
                  const owner = Number(row.ownerFeePercentage ?? 0);
                  const customerPct = Number.isFinite(customer) ? customer : 0;
                  const ownerPct = Number.isFinite(owner) ? owner : 0;
                  const total = customerPct + ownerPct;
                  const validTotal = Math.abs(total - 100) <= 0.0001;
                  const typeName =
                    formatOptional(row.feeTypeName) !== "—"
                      ? formatOptional(row.feeTypeName)
                      : row.feeTypeId != null
                        ? `Type #${row.feeTypeId}`
                        : "—";

                  return (
                    <div
                      key={`${row.id ?? "row"}-${row.feeTypeId ?? index}-${index}`}
                      className="rounded-xl border border-border/80 bg-background p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">
                            {typeName.slice(0, 1).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-base font-semibold text-foreground">{typeName}</p>
                            <p className="text-xs text-muted-foreground">Maintenance fee split rule</p>
                          </div>
                        </div>
                        {canEditContract ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={`Edit ${typeName}`}
                            onClick={() => openFeeEditor(index)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                        ) : null}
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                        <div className="rounded-md border border-border/70 bg-muted/20 px-3 py-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            Customer
                          </p>
                          <p className="mt-1 text-lg font-bold text-primary tabular-nums">
                            {formatPercent(customerPct)}
                          </p>
                        </div>
                        <div className="rounded-md border border-border/70 bg-muted/20 px-3 py-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            Owner
                          </p>
                          <p className="mt-1 text-lg font-bold text-violet-600 tabular-nums">
                            {formatPercent(ownerPct)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          <span>Split bar</span>
                          <span>
                            {formatPercent(customerPct)} / {formatPercent(ownerPct)}
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                          <div className="flex h-full w-full">
                            <div
                              className="h-full bg-primary"
                              style={{ width: `${Math.max(0, Math.min(100, customerPct))}%` }}
                            />
                            <div
                              className="h-full bg-violet-500"
                              style={{ width: `${Math.max(0, Math.min(100, ownerPct))}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-end justify-between border-t border-border/70 pt-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Total charge
                        </p>
                        <p
                          className={cn(
                            "text-2xl font-bold tabular-nums",
                            validTotal ? "text-primary" : "text-destructive",
                          )}
                        >
                          {Number.isFinite(total) ? `${total}%` : "—"}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </DetailCard>

          <section>
            <h3 className="mb-3 text-sm font-semibold text-foreground">
              Contract terms
            </h3>
            <dl className="rounded-lg border border-border bg-background px-4 shadow-sm sm:grid sm:grid-cols-2 sm:gap-x-8 sm:px-6 lg:gap-x-12">
              {contractTermsLines(contractQ.data).map((row) => (
                <MetaRow key={row.label} label={row.label} value={row.value} />
              ))}
            </dl>
          </section>

          {contractQ.data.billingCycle === "CUSTOM" &&
          (contractQ.data.paymentTerms?.length ?? 0) > 0 ? (
            <section>
              <h3 className="mb-3 text-sm font-semibold text-foreground">
                Payment milestones
              </h3>
              <div className="space-y-4">
                {[...groupPaymentTermsByService(contractQ.data.paymentTerms ?? [])].map(
                  ([key, rows]) => (
                    <div
                      key={String(key)}
                      className="rounded-lg border border-border bg-background px-4 py-3 shadow-sm"
                    >
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {typeof key === "number" ? `Service #${key}` : "General"}
                      </p>
                      <ul className="space-y-2">
                        {rows.map((row, idx) => (
                          <li
                            key={row.id ?? `${key}-${idx}`}
                            className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
                          >
                            <span className="text-foreground">{row.deliverables}</span>
                            <span className="font-medium tabular-nums text-muted-foreground">
                              {Number(row.paymentPercent).toFixed(2)}%
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ),
                )}
              </div>
            </section>
          ) : null}

          {additionalFormId != null ? (
            <section className="rounded-lg border border-border bg-background p-4 shadow-sm sm:p-6">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Additional form responses
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Template #{additionalFormId}
                    {frmQ.data?.name ? ` - ${frmQ.data.name}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {canEditContract && additionalFormEditPath ? (
                    <Button variant="outline" size="sm" className="gap-1.5" asChild>
                      <Link to={additionalFormEditPath}>
                        <Pencil className="size-3.5" aria-hidden />
                        Edit
                      </Link>
                    </Button>
                  ) : null}
                  {frmQ.isLoading ? (
                    <span className="inline-flex rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
                      Loading template
                    </span>
                  ) : null}
                </div>
              </div>

              {frmQ.isError ? (
                <p className="text-sm text-destructive">
                  Could not load form template metadata. Saved values are still
                  shown when available.
                </p>
              ) : sortedAdditionalFormInputs.length ? (
                <div className="space-y-3">
                  {sortedAdditionalFormInputs.map((input) => {
                      const answer =
                        contractQ.data.additionalFormValues?.find(
                          (v) =>
                            v.inputId === input.id ||
                            v.fieldName === input.fieldName,
                        )?.valueText ?? null;
                      return (
                        <div
                          key={input.id ?? input.fieldName}
                          className="rounded-md border border-border/70 bg-muted/20 px-3 py-2"
                        >
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            {input.label || input.fieldName}
                          </p>
                          <div className="mt-1 overflow-hidden text-sm text-foreground">
                            {renderAdditionalFormAnswer(input, answer)}
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No fields found for this template.
                </p>
              )}
            </section>
          ) : null}
          </TabsContent>

          <TabsContent value="documents" className="mt-0 focus-visible:ring-0">
            <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
              <DocumentManager
                entityType="CONTRACT"
                entityId={contractId}
                title="Contract documents"
                uploadedBy={documentUploadedBy}
                prtyApiOrigin={appEnv.prtyApiOrigin}
                getAccessToken={() => getAccessToken() ?? undefined}
                paginationPageParam="contractDocPage"
                paginationPageSizeParam="contractDocPageSize"
              />
            </div>
          </TabsContent>

          <TabsContent value="notes" className="mt-0 focus-visible:ring-0">
            <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
              <NoteManager
                entityType="CONTRACT"
                entityId={contractId}
                title="Contract notes"
                readOnly={!canEditContract}
                getAccessToken={() => getAccessToken() ?? undefined}
                paginationPageParam="contractNotePage"
                paginationPageSizeParam="contractNotePageSize"
              />
            </div>
          </TabsContent>

          <TabsContent value="invoices" className="mt-0 focus-visible:ring-0">
            <div className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="max-w-2xl text-sm text-muted-foreground">
                  Invoices linked to this contract&apos;s billing sources (for example catalog services on this
                  contract). You can issue more than one invoice over the contract lifetime.
                </p>
                {contractQ.data && taxParams && canListInvoices ? (
                  <Button size="sm" className="shrink-0 gap-1.5" asChild>
                    <Link to={`/billing/tax-invoice/new?${taxParams}`}>
                      <FileText className="size-3.5" aria-hidden />
                      New tax invoice
                    </Link>
                  </Button>
                ) : null}
              </div>

              {!canListInvoices ? (
                <p className="text-sm text-muted-foreground">
                  You don&apos;t have permission to view billing invoices.
                </p>
              ) : invoiceFilters.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No invoice list filters could be derived from this contract (missing service offer link). You can
                  still create invoices from Billing if you have access.
                </p>
              ) : invoicesQ.isLoading ? (
                <p className="text-sm text-muted-foreground">Loading invoices…</p>
              ) : invoicesQ.isError ? (
                <p className="text-sm text-destructive">
                  {invoicesQ.error instanceof Error ? invoicesQ.error.message : "Could not load invoices."}
                </p>
              ) : (invoicesQ.data?.length ?? 0) === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No tax invoices yet for this contract&apos;s billing sources. Use New tax invoice when you&apos;re
                  ready.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="px-3 py-2">Invoice #</th>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Customer</th>
                        <th className="px-3 py-2">Amount</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(invoicesQ.data ?? []).map((row) => (
                        <tr
                          key={row.id}
                          aria-label={`Open tax invoice ${row.taxInvoiceNumber?.trim() || `#${row.id}`}`}
                          className="cursor-pointer border-b transition-colors hover:bg-muted/80"
                          onClick={(e) => {
                            if (!(e.target instanceof HTMLElement)) return;
                            if (
                              e.target.closest(
                                "a, button, input, select, textarea, [role='button'], [role='menuitem']",
                              )
                            ) {
                              return;
                            }
                            navigate(`/billing/tax-invoice/${row.id}`);
                          }}
                        >
                          <td className="px-3 py-2 font-medium">
                            {row.taxInvoiceNumber?.trim() || `#${row.id}`}
                          </td>
                          <td className="px-3 py-2">{row.documentDate || "—"}</td>
                          <td className="px-3 py-2">{row.customerName || "—"}</td>
                          <td className="px-3 py-2">
                            {typeof row.grandTotal === "number" && Number.isFinite(row.grandTotal)
                              ? thb.format(row.grandTotal)
                              : (() => {
                                  const n =
                                    row.grandTotal != null && String(row.grandTotal).trim() !== ""
                                      ? Number(row.grandTotal)
                                      : NaN;
                                  return Number.isFinite(n) ? thb.format(n) : "—";
                                })()}
                          </td>
                          <td className="px-3 py-2">{row.status || "—"}</td>
                          <td className="px-3 py-2 text-right">
                            <Button variant="outline" size="sm" asChild>
                              <Link to={`/billing/tax-invoice/${row.id}`}>View detail</Link>
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="repayment-schedule" className="mt-0 focus-visible:ring-0">
            <div className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Repayment schedule</h3>
                  <p className="max-w-2xl text-sm text-muted-foreground">
                    Periodic billing installments generated for this contract. Invoices are automatically created in PENDING status by the scheduler when each billing date arrives.
                  </p>
                </div>
                {contractQ.data && !contractQ.data.customerSigned && canEditContract ? (
                  <Button
                    type="button"
                    size="sm"
                    className="gap-1.5"
                    disabled={isRecordingCustomerSignature}
                    onClick={() => void markCustomerSigned()}
                  >
                    <CheckCircle2 className="size-3.5" aria-hidden />
                    {isRecordingCustomerSignature ? "Recording signature…" : "Customer signed — generate schedule"}
                  </Button>
                ) : null}
              </div>

              {!contractQ.data.customerSigned ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-12 text-center">
                  <div className="rounded-full bg-muted p-3 text-muted-foreground">
                    <CheckCircle2 className="size-6" />
                  </div>
                  <h4 className="mt-3 text-sm font-semibold text-foreground">Customer signature pending</h4>
                  <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                    Repayment schedules are generated once customer sign-off is confirmed. Click &quot;Customer signed — done&quot; to generate the payment plan.
                  </p>
                </div>
              ) : repaymentScheduleQ.isLoading ? (
                <p className="text-sm text-muted-foreground">Loading repayment schedule…</p>
              ) : effectiveRepaymentSchedules.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Customer signature has been recorded, but no repayment schedule entries were generated (this may occur if the contract uses custom milestone terms or dates are missing).
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground">Total installments</p>
                      <p className="mt-1 text-lg font-bold text-foreground">
                        {effectiveRepaymentSchedules.length}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground">Scheduled</p>
                      <p className="mt-1 text-lg font-bold text-blue-600">
                        {effectiveRepaymentSchedules.filter((s) => s.status === "SCHEDULED").length}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground">Invoiced</p>
                      <p className="mt-1 text-lg font-bold text-amber-600">
                        {effectiveRepaymentSchedules.filter((s) => s.status === "INVOICED").length}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground">Total amount</p>
                      <p className="mt-1 text-lg font-bold text-foreground">
                        {thb.format(
                          effectiveRepaymentSchedules.reduce((sum, s) => sum + (Number(s.amountThb) || 0), 0)
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="min-w-full divide-y divide-border text-sm">
                      <thead className="bg-muted/40 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <tr>
                          <th className="px-4 py-3">#</th>
                          <th className="px-4 py-3">Billing date</th>
                          <th className="px-4 py-3">Due date</th>
                          <th className="px-4 py-3">Period</th>
                          <th className="px-4 py-3 text-right">Amount</th>
                          <th className="px-4 py-3 text-center">Status</th>
                          <th className="px-4 py-3">Linked Invoice</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {effectiveRepaymentSchedules.map((row) => (
                          <tr key={row.id ?? row.installmentNumber} className="hover:bg-muted/20">
                            <td className="px-4 py-3 font-medium text-foreground">
                              #{row.installmentNumber}
                            </td>
                            <td className="px-4 py-3 text-foreground">{row.billingDate}</td>
                            <td className="px-4 py-3 text-foreground">{row.dueDate}</td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {row.periodStartDate && row.periodEndDate
                                ? `${row.periodStartDate} → ${row.periodEndDate}`
                                : "—"}
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-foreground tabular-nums">
                              {thb.format(row.amountThb)}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                                  row.status === "INVOICED"
                                    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                    : row.status === "PAID"
                                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                      : row.status === "CANCELLED"
                                        ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                                        : "bg-blue-500/10 text-blue-600 dark:text-blue-400",
                                )}
                              >
                                {row.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs">
                              {row.taxInvoiceNumber || row.taxInvoiceId ? (
                                <a
                                  href={row.taxInvoiceId ? `/billing/invoices/${row.taxInvoiceId}` : `/billing/invoices`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-mono text-primary hover:underline"
                                  title="Open invoice details"
                                >
                                  <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                  <span>{row.taxInvoiceNumber ?? `#${row.taxInvoiceId}`}</span>
                                </a>
                              ) : row.notes ? (
                                <span className="text-muted-foreground">{row.notes}</span>
                              ) : (
                                <span className="text-muted-foreground/60">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      ) : null}

      <ConfirmAlertModal
        open={duplicateConfirmOpen}
        onOpenChange={setDuplicateConfirmOpen}
        title="Duplicate this contract?"
        description="A new contract will be created with the same terms and form answers. You will be taken to the new contract."
        confirmLabel="Duplicate"
        pending={duplicateMut.isPending}
        onConfirm={async () => {
          try {
            const created = await duplicateMut.mutateAsync({ id: contractId });
            showToast.success({
              title: "Contract duplicated",
              description: `Opened contract #${created.id}.`,
            });
            if (embedded) {
              onDuplicated?.(created.id);
            } else {
              navigate(`/contracts/${created.id}`);
            }
          } catch (e: unknown) {
            showToast.error({
              title: "Could not duplicate contract",
              description: e instanceof Error ? e.message : "Unknown error.",
            });
            throw e;
          }
        }}
      />

      <ConfirmAlertModal
        open={pendingDelete}
        onOpenChange={setPendingDelete}
        title={contractId != null ? `Delete service contract #${contractId}?` : "Delete service contract?"}
        description="The contract will be soft-deleted and removed from lists. Linked tax invoices are not deleted."
        destructive
        confirmLabel="Delete"
        pending={deleteMut.isPending}
        onConfirm={async () => {
          if (contractId == null) return;
          try {
            await deleteMut.mutateAsync(contractId);
            showToast.success({ title: "Service contract deleted" });
            if (embedded) {
              onDeleted?.();
              onClose?.();
            } else {
              navigate("/contracts", { replace: true });
            }
          } catch (e: unknown) {
            showToast.error({
              title: "Delete failed",
              description: e instanceof Error ? e.message : "Unknown error.",
            });
          } finally {
            setPendingDelete(false);
          }
        }}
      />

      <Dialog open={feeEditOpen} onOpenChange={(open) => (open ? setFeeEditOpen(true) : closeFeeEditor())}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit maintenance request fee</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Maintenance request type
              </p>
              <p className="mt-1 text-sm font-medium text-foreground">{editingFeeTypeName}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Customer fee %
                </p>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  value={customerFeeDraft}
                  onChange={(e) => setCustomerFeeDraft(e.target.value)}
                />
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Owner fee %
                </p>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  value={ownerFeeDraft}
                  onChange={(e) => setOwnerFeeDraft(e.target.value)}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Total must equal 100%.
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeFeeEditor}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void saveFeeEditor()} disabled={updateMut.isPending}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={feeCreateOpen} onOpenChange={(open) => (open ? setFeeCreateOpen(true) : closeFeeCreator())}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add maintenance request fee</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Maintenance request type
              </p>
              <MaintenanceRequestFeeTypeCombobox
                apis={apis}
                value={newFeeTypeId}
                displayName={newFeeTypeName}
                onSelect={(row) => {
                  setNewFeeTypeId(row.id);
                  setNewFeeTypeName(row.name);
                }}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Customer fee %
                </p>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  value={newCustomerFeeDraft}
                  onChange={(e) => setNewCustomerFeeDraft(e.target.value)}
                />
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Owner fee %
                </p>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  value={newOwnerFeeDraft}
                  onChange={(e) => setNewOwnerFeeDraft(e.target.value)}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Total must equal 100%.</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeFeeCreator}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void saveNewFee()} disabled={updateMut.isPending}>
              Add fee
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
