import { usePermissionAuthorization } from "@repo/admin-access";
import {
  asContractApisForFrm,
  createRentalContractApis,
  MaintenanceRequestFeeTypeCombobox,
  useDuplicateRentalContractMutation,
  useDeleteRentalContractMutation,
  useFrmFormQuery,
  useRentalContractQuery,
  useUpdateRentalContractMutation,
  type RentalContractDto,
} from "@repo/rental-contract";
import type { FrmInputDto } from "@repo/contract";
import { serviceContractTermLabel } from "@repo/contract";
import { getAccessToken, readSessionFromCookies } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { DocumentManager } from "@repo/document-manager";
import { NoteManager } from "@repo/note-manager";
import {
  Button,
  cn,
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
import { useQuery } from "@tanstack/react-query";
import { CalendarCheck, CheckCircle2, Copy, FileText, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@rental-service/components/PageHeader";
import { MaintenanceRequestFeesDetailSection } from "@rental-service/features/contracts/MaintenanceRequestFeesDetailSection";
import { SmallServicesSection } from "@rental-service/features/small-service/SmallServicesSection";
import {
  taxInvoiceListFiltersForRentalContract,
  taxInvoiceNewSearchParams,
} from "@rental-service/features/contracts/tax-invoice-rental-contract-link";
import {
  displayAdditionalAnswerLine,
  downloadRentalContractAdditionalFormPdf,
  previewRentalContractAdditionalFormPdf,
} from "@rental-service/lib/rental-contract-additional-form-pdf";
import { postTaxInvoicesPageable, type TaxInvoiceListItem } from "@rental-service/shared/api/lily-billing-tax-invoices";
import { getLilyOrganizationById } from "@rental-service/shared/api/lily-organization-api";
import { getLilyUserById } from "@rental-service/shared/api/lily-users-api";
import {
  adminOrganizationDetailPath,
  contractLinkedEntityDetailPath,
  rentalContractEditPath,
  tenantCustomerDetailPath,
} from "@rental-service/shared/lib/admin-shell-paths";
import {
  fetchRentalContractLinkedEntityDetail,
  isKnownRentalContractEntityType,
  type RentalContractLinkedEntityDetail,
} from "@rental-service/shared/lib/rental-contract-linked-entity";
import type { LilyUserDto } from "@rental-service/shared/types/lily-user.types";

const P = {
  read: "rental-service.rental-contract.read",
  update: "rental-service.rental-contract.update",
  duplicate: "rental-service.rental-contract.duplicate",
  delete: "rental-service.rental-contract.delete",
  tenantCustomerRead: "tenants.customer.read",
  orgView: "organizations.view.placeholder",
  billingInvoiceList: "billing.invoice.list",
} as const;

const thb = new Intl.NumberFormat("en-TH", { style: "currency", currency: "THB", maximumFractionDigits: 0 });

const rentalContractTabTriggerClassName =
  "rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm";

function parseId(param: string | undefined): number | undefined {
  if (!param) return undefined;
  const n = Number(param);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function formatOptional(v: string | null | undefined): string {
  const t = (v ?? "").trim();
  return t || "—";
}

function displayLilyUserName(user: LilyUserDto): string {
  const full = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
  if (full) return full;
  if (user.username?.trim()) return user.username.trim();
  if (user.email?.trim()) return user.email.trim();
  return `User #${user.id}`;
}

function paymentDueDayLabel(c: RentalContractDto): string {
  const d = c.invoiceDueDayOfMonth;
  if (d != null && d >= 1 && d <= 31) return `Day ${d} of each billing cycle`;
  if (c.invoiceDueDate?.trim()) return c.invoiceDueDate;
  return "—";
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-border py-3 last:border-b-0 sm:grid sm:grid-cols-[minmax(140px,200px)_1fr] sm:gap-4">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm text-foreground sm:mt-0">{value}</dd>
    </div>
  );
}

function StatLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border/60 py-2 last:border-b-0 sm:flex-row sm:justify-between">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground sm:text-right">{value}</span>
    </div>
  );
}

function LinkedEntityBody({ linked }: { linked: RentalContractLinkedEntityDetail }) {
  if (linked.entityType === "UNIT") {
    return (
      <>
        <p className="text-base font-medium">{formatOptional(linked.detail.name)}</p>
        <StatLine label="Code" value={formatOptional(linked.detail.code)} />
        <StatLine label="Floor" value={formatOptional(linked.detail.floorDisplayName)} />
        <StatLine label="Unit id" value={String(linked.detail.id)} />
      </>
    );
  }
  if (linked.entityType === "PROJECT") {
    return (
      <>
        <p className="text-base font-medium">{formatOptional(linked.detail.name)}</p>
        <StatLine label="City" value={formatOptional(linked.detail.cityName)} />
      </>
    );
  }
  if (linked.entityType === "BUILDING") {
    return (
      <>
        <p className="text-base font-medium">{formatOptional(linked.detail.name)}</p>
        <StatLine label="Code" value={formatOptional(linked.detail.code)} />
      </>
    );
  }
  return (
    <>
      <p className="text-base font-medium">{formatOptional(linked.detail.displayName)}</p>
      <StatLine label="Floor id" value={String(linked.detail.id)} />
    </>
  );
}

function renderAdditionalFormAnswer(input: FrmInputDto, rawValue: string | null | undefined): ReactNode {
  if (input.inputType === "textarea") {
    return <RichTextAnswerDisplay content={rawValue} mode="rich" />;
  }
  return (
    <p className="mt-1 whitespace-pre-wrap text-sm">{displayAdditionalAnswerLine(input, rawValue)}</p>
  );
}

export function RentalContractDetailPage() {
  const { contractId: contractIdParam } = useParams<{ contractId: string }>();
  const contractId = parseId(contractIdParam);
  const navigate = useNavigate();
  const { hasPermission, isLoading: permsLoading } = usePermissionAuthorization();

  const apis = useMemo(() => createRentalContractApis(), []);
  const frmApis = useMemo(() => asContractApisForFrm(apis), [apis]);
  const contractQ = useRentalContractQuery(apis, contractId);
  const duplicateMut = useDuplicateRentalContractMutation(apis);
  const deleteMut = useDeleteRentalContractMutation(apis);
  const updateMut = useUpdateRentalContractMutation(apis);
  const contract = contractQ.data;
  const additionalFormId = contract?.additionalFormId ?? null;
  const frmQ = useFrmFormQuery(frmApis, additionalFormId);

  const [duplicateConfirmOpen, setDuplicateConfirmOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(false);
  const [feeEditOpen, setFeeEditOpen] = useState(false);
  const [feeCreateOpen, setFeeCreateOpen] = useState(false);
  const [editingFeeIndex, setEditingFeeIndex] = useState<number | null>(null);
  const [customerFeeDraft, setCustomerFeeDraft] = useState("");
  const [ownerFeeDraft, setOwnerFeeDraft] = useState("");
  const [newFeeTypeId, setNewFeeTypeId] = useState<number | null>(null);
  const [newCustomerFeeDraft, setNewCustomerFeeDraft] = useState("0");
  const [newOwnerFeeDraft, setNewOwnerFeeDraft] = useState("100");

  const canRead = !permsLoading && hasPermission(P.read);
  const canUpdate = !permsLoading && hasPermission(P.update);
  const canDuplicate = !permsLoading && hasPermission(P.duplicate);
  const canDelete = !permsLoading && hasPermission(P.delete);
  const canListInvoices = !permsLoading && hasPermission(P.billingInvoiceList);
  const canSeeTenant = !permsLoading && hasPermission(P.tenantCustomerRead);
  const canSeeOrg = !permsLoading && hasPermission(P.orgView);

  const sortedInputs = useMemo(() => {
    const inputs = frmQ.data?.inputs;
    if (!inputs?.length) return [];
    return [...inputs].sort((a, b) => a.displayOrder - b.displayOrder);
  }, [frmQ.data?.inputs]);

  const canExportPdf =
    contract != null && contract.additionalFormId != null && sortedInputs.length > 0 && !frmQ.isLoading;

  const customerUserQ = useQuery({
    queryKey: ["rental-service", "user", contract?.customerUserId],
    queryFn: () => getLilyUserById(contract!.customerUserId),
    enabled: contract != null,
  });

  const orgQ = useQuery({
    queryKey: ["rental-service", "organization", contract?.organizationId],
    queryFn: () => getLilyOrganizationById(contract!.organizationId!),
    enabled: contract != null && (contract.organizationId ?? 0) > 0,
  });

  const linkedEntityQ = useQuery({
    queryKey: ["rental-service", "linked-entity", contract?.entityType, contract?.entityId],
    queryFn: () => fetchRentalContractLinkedEntityDetail(contract!.entityType, contract!.entityId!),
    enabled:
      contract != null &&
      (contract.entityId ?? 0) > 0 &&
      isKnownRentalContractEntityType(contract.entityType),
  });

  const invoiceFilters = useMemo(
    () => (contract != null ? taxInvoiceListFiltersForRentalContract(contract) : []),
    [contract],
  );

  const invoicesQ = useQuery({
    queryKey: ["rental-service", "invoices", contractId, invoiceFilters],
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
        for (const row of rows) byId.set(row.id, row);
      }
      return Array.from(byId.values());
    },
    enabled: contractId != null && canListInvoices && invoiceFilters.length > 0 && contract != null,
  });

  const repaymentScheduleQ = useQuery({
    queryKey: ["rental-service", "repayment-schedules", contractId],
    queryFn: async () => {
      if (contractId == null) return [];
      try {
        return await apis.getContractRepaymentSchedules(contractId);
      } catch {
        return contractQ.data?.repaymentSchedule ?? [];
      }
    },
    enabled: contractId != null && contract != null,
  });

  const effectiveRepaymentSchedules = useMemo(() => {
    if (repaymentScheduleQ.data && repaymentScheduleQ.data.length > 0) {
      return repaymentScheduleQ.data;
    }
    return contractQ.data?.repaymentSchedule ?? [];
  }, [repaymentScheduleQ.data, contractQ.data?.repaymentSchedule]);

  const [isRecordingCustomerSignature, setIsRecordingCustomerSignature] = useState(false);
  const [isGeneratingSchedule, setIsGeneratingSchedule] = useState(false);

  const markCustomerSigned = async () => {
    if (contractId == null) return;
    setIsRecordingCustomerSignature(true);
    try {
      await apis.markCustomerSigned(contractId);
      showToast.success({
        title: "Customer signed recorded",
        description: "Repayment schedule has been generated.",
      });
      await Promise.all([contractQ.refetch(), repaymentScheduleQ.refetch()]);
    } catch (e) {
      showToast.error({
        title: "Failed to record signature",
        description: e instanceof Error ? e.message : "Could not record signature",
      });
    } finally {
      setIsRecordingCustomerSignature(false);
    }
  };

  const handleGenerateSchedule = async () => {
    if (contractId == null) return;
    setIsGeneratingSchedule(true);
    try {
      await apis.generateRepaymentSchedule(contractId);
      showToast.success({
        title: "Repayment schedule generated",
        description: "Billing installments have been calculated and saved.",
      });
      await Promise.all([contractQ.refetch(), repaymentScheduleQ.refetch()]);
    } catch (e) {
      showToast.error({
        title: "Failed to generate schedule",
        description: e instanceof Error ? e.message : "Could not generate schedule",
      });
    } finally {
      setIsGeneratingSchedule(false);
    }
  };

  const documentUploadedBy = useMemo(() => {
    const u = readSessionFromCookies()?.user;
    return u?.name?.trim() || u?.email?.trim() || "";
  }, []);

  const persistMaintenanceFees = async (
    nextFees: Array<{ feeTypeId: number; customerFeePercentage: number; ownerFeePercentage: number }>,
    successTitle: string,
  ) => {
    const c = contractQ.data;
    if (!c || contractId == null) return;
    try {
      await updateMut.mutateAsync({
        id: contractId,
        body: {
          customerUserId: c.customerUserId,
          entityType: c.entityType,
          entityId: c.entityId,
          contractStartDate: c.contractStartDate,
          contractEndDate: c.contractEndDate,
          invoiceDueDayOfMonth: c.invoiceDueDayOfMonth,
          renew: false,
          billingCycle: c.billingCycle,
          cancellationNoticePeriod: c.cancellationNoticePeriod,
          agreedPaymentAmountThb: Number(c.agreedPaymentAmountThb ?? 0),
          additionalFormId: c.additionalFormId,
          additionalFormValues: (c.additionalFormValues ?? [])
            .filter((v) => v.inputId != null)
            .map((v) => ({ inputId: Number(v.inputId), value: v.valueText ?? null })),
          maintenanceRequestFees: nextFees,
        },
      });
      showToast.success({ title: successTitle });
      void contractQ.refetch();
    } catch (e) {
      showToast.error({
        title: "Could not update fees",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    }
  };

  if (contractId == null) {
    return (
      <div className="space-y-4 p-4 sm:p-6">
        <PageHeader breadcrumbs={[{ label: "Rental service", to: "/rental-service" }, { label: "Invalid" }]} title="Invalid link" />
        <ErrorState variant="muted" title="Bad URL" description="Missing contract id." />
      </div>
    );
  }

  const editPath = rentalContractEditPath(contractId);
  const taxParams = contract ? taxInvoiceNewSearchParams(contract) : "";
  const entityPath = contractLinkedEntityDetailPath(contract?.entityType, contract?.entityId);

  return (
    <div className="w-full min-w-0 space-y-6 p-4 sm:p-6">
      <PageHeader
        breadcrumbs={[{ label: "Rental service", to: "/rental-service" }, { label: `Contract #${contractId}` }]}
        title={`Rental contract #${contractId}`}
        description="Rental service contract with documents and linked tax invoices."
        actions={
          <>
            {canExportPdf && canRead ? (
              <>
                <Button type="button" variant="outline" size="sm" onClick={() => void previewRentalContractAdditionalFormPdf(apis, contractId)}>
                  Preview PDF
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => void downloadRentalContractAdditionalFormPdf(apis, contractId)}>
                  Download PDF
                </Button>
              </>
            ) : null}
            {canUpdate ? (
              <Button variant="outline" size="sm" asChild>
                <Link to={editPath}>
                  <Pencil className="mr-1 size-3.5" />
                  Edit
                </Link>
              </Button>
            ) : null}
            {contract && canDuplicate ? (
              <Button type="button" variant="outline" size="sm" onClick={() => setDuplicateConfirmOpen(true)}>
                <Copy className="mr-1 size-3.5" />
                Duplicate
              </Button>
            ) : null}
            {contract && canDelete ? (
              <Button type="button" variant="destructive" size="sm" onClick={() => setPendingDelete(true)}>
                <Trash2 className="mr-1 size-3.5" />
                Delete
              </Button>
            ) : null}
          </>
        }
      />

      {contractQ.isLoading ? (
        <Skeleton className="h-40 w-full rounded-lg" />
      ) : contractQ.isError || !contract ? (
        <ErrorState variant="muted" title="Could not load contract" description={contractQ.error instanceof Error ? contractQ.error.message : "Unknown error"} />
      ) : (
        <Tabs defaultValue="overview" className="w-full min-w-0 space-y-4">
          <TabsList className="inline-flex h-auto w-auto max-w-full justify-start gap-1 rounded-lg border border-border bg-muted/40 p-1 overflow-x-auto">
            <TabsTrigger value="overview" className={rentalContractTabTriggerClassName}>
              Overview
            </TabsTrigger>
            <TabsTrigger value="documents" className={rentalContractTabTriggerClassName}>
              Documents
            </TabsTrigger>
            <TabsTrigger value="notes" className={rentalContractTabTriggerClassName}>
              Notes
            </TabsTrigger>
            <TabsTrigger value="invoices" className={rentalContractTabTriggerClassName}>
              Invoices
            </TabsTrigger>
            <TabsTrigger value="repayment-schedule" className={rentalContractTabTriggerClassName}>
              Repayment schedule
            </TabsTrigger>
            <TabsTrigger value="services" className={rentalContractTabTriggerClassName}>
              Services
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-0 w-full min-w-0 space-y-4 focus-visible:ring-0">
            <div className="grid gap-4 md:grid-cols-2">
              <section className="rounded-lg border border-border p-4">
                <h3 className="text-sm font-semibold">Customer</h3>
                {customerUserQ.data ? (
                  <>
                    <p className="mt-2 font-medium">{displayLilyUserName(customerUserQ.data)}</p>
                    {canSeeTenant ? (
                      <Link to={tenantCustomerDetailPath(customerUserQ.data.id)} className="text-xs text-primary hover:underline">
                        View customer
                      </Link>
                    ) : null}
                  </>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">Loading…</p>
                )}
              </section>
              <section className="rounded-lg border border-border p-4">
                <h3 className="text-sm font-semibold">Organization</h3>
                {orgQ.data ? (
                  <>
                    <p className="mt-2 font-medium">{formatOptional(orgQ.data.name)}</p>
                    {canSeeOrg && contract.organizationId ? (
                      <Link to={adminOrganizationDetailPath(contract.organizationId)} className="text-xs text-primary hover:underline">
                        View organization
                      </Link>
                    ) : null}
                  </>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">—</p>
                )}
              </section>
            </div>

            <section className="rounded-lg border border-border px-4 sm:px-6">
              <h3 className="py-3 text-sm font-semibold">Contract terms</h3>
              <dl>
                <MetaRow label="Period" value={`${contract.contractStartDate} → ${contract.contractEndDate}`} />
                <MetaRow
                  label="Contract term"
                  value={serviceContractTermLabel(contract.contractTermMonths)}
                />
                <MetaRow label="Billing cycle" value={String(contract.billingCycle)} />
                <MetaRow label="Payment due day" value={paymentDueDayLabel(contract)} />
                <MetaRow
                  label="Agreed rent"
                  value={
                    contract.agreedPaymentAmountThb != null
                      ? thb.format(Number(contract.agreedPaymentAmountThb))
                      : "—"
                  }
                />
                <MetaRow
                  label="Security deposit"
                  value={
                    contract.securityDepositThb != null
                      ? thb.format(Number(contract.securityDepositThb))
                      : "—"
                  }
                />
                <MetaRow label="Cancellation notice" value={`${contract.cancellationNoticePeriod} days`} />
                {contract.holdingDepositAgreementId ? (
                  <MetaRow label="Holding deposit" value={`Agreement #${contract.holdingDepositAgreementId}`} />
                ) : null}
              </dl>
            </section>

            <section className="rounded-lg border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Linked entity</h3>
                {entityPath ? (
                  <Link to={entityPath} className="text-xs text-primary hover:underline">
                    Open in property module
                  </Link>
                ) : null}
              </div>
              {linkedEntityQ.data ? (
                <div className="mt-3">
                  <LinkedEntityBody linked={linkedEntityQ.data} />
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  {contract.entityType ?? "—"}
                  {contract.entityId != null ? ` #${contract.entityId}` : ""}
                </p>
              )}
            </section>

            <MaintenanceRequestFeesDetailSection
              fees={contract.maintenanceRequestFees ?? []}
              canEdit={canUpdate}
              onAdd={canUpdate ? () => setFeeCreateOpen(true) : undefined}
              onEdit={
                canUpdate
                  ? (index) => {
                      const row = contract.maintenanceRequestFees?.[index];
                      if (!row) return;
                      setEditingFeeIndex(index);
                      setCustomerFeeDraft(String(row.customerFeePercentage ?? 0));
                      setOwnerFeeDraft(String(row.ownerFeePercentage ?? 0));
                      setFeeEditOpen(true);
                    }
                  : undefined
              }
            />

            {additionalFormId != null ? (
              <section className="rounded-lg border border-border p-4">
                <h3 className="text-sm font-semibold">Additional form responses</h3>
                <p className="text-xs text-muted-foreground">Template #{additionalFormId}</p>
                <div className="mt-3 space-y-2">
                  {sortedInputs.map((input) => {
                    const answer =
                      contract.additionalFormValues?.find(
                        (v) => v.inputId === input.id || v.fieldName === input.fieldName,
                      )?.valueText ?? null;
                    return (
                      <div key={input.id ?? input.fieldName} className="rounded-md border border-border/70 bg-muted/20 px-3 py-2">
                        <p className="text-xs font-semibold uppercase text-muted-foreground">{input.label || input.fieldName}</p>
                        {renderAdditionalFormAnswer(input, answer)}
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}
          </TabsContent>

          <TabsContent value="documents">
            <div className="rounded-lg border border-border bg-card p-5">
              <DocumentManager
                entityType="CONTRACT"
                entityId={contractId}
                title="Rental contract documents"
                uploadedBy={documentUploadedBy}
                prtyApiOrigin={appEnv.prtyApiOrigin}
                getAccessToken={() => getAccessToken() ?? undefined}
              />
            </div>
          </TabsContent>

          <TabsContent value="notes">
            <div className="rounded-lg border border-border bg-card p-5">
              <NoteManager
                entityType="CONTRACT"
                entityId={contractId}
                title="Rental contract notes"
                readOnly={!canUpdate}
                getAccessToken={() => getAccessToken() ?? undefined}
                paginationPageParam="rentalNotePage"
                paginationPageSizeParam="rentalNotePageSize"
              />
            </div>
          </TabsContent>

          <TabsContent value="invoices">
            <div className="space-y-4 rounded-lg border border-border bg-card p-5">
              {canListInvoices && taxParams ? (
                <Button size="sm" asChild>
                  <Link to={`/billing/tax-invoice/new?${taxParams}`}>
                    <FileText className="mr-1 size-3.5" />
                    New tax invoice
                  </Link>
                </Button>
              ) : null}
              {!canListInvoices ? (
                <p className="text-sm text-muted-foreground">No permission to list invoices.</p>
              ) : invoicesQ.isLoading ? (
                <p className="text-sm text-muted-foreground">Loading invoices…</p>
              ) : invoicesQ.isError ? (
                <p className="text-sm text-destructive">
                  {invoicesQ.error instanceof Error
                    ? invoicesQ.error.message
                    : "Could not load invoices."}
                </p>
              ) : (invoicesQ.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No tax invoices linked yet.</p>
              ) : (
                <ul className="divide-y divide-border rounded-md border border-border">
                  {(invoicesQ.data ?? []).map((inv) => (
                    <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium">{inv.taxInvoiceNumber ?? `Invoice #${inv.id}`}</p>
                        <p className="text-xs text-muted-foreground">
                          {inv.status ?? "—"}
                          {inv.documentDate ? ` · ${inv.documentDate}` : ""}
                        </p>
                      </div>
                      <Link to={`/billing/tax-invoice/${inv.id}`} className="shrink-0 text-primary hover:underline">
                        View
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </TabsContent>

          <TabsContent value="repayment-schedule" className="mt-0 focus-visible:ring-0">
            <div className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Repayment schedule</h3>
                  <p className="max-w-2xl text-sm text-muted-foreground">
                    Periodic rental billing installments generated for this contract.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {contract && !contract.customerSigned && canUpdate ? (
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
                  {contract && canUpdate ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      disabled={isGeneratingSchedule}
                      onClick={() => void handleGenerateSchedule()}
                    >
                      <RefreshCw className={cn("size-3.5", isGeneratingSchedule && "animate-spin")} aria-hidden />
                      {isGeneratingSchedule ? "Generating…" : effectiveRepaymentSchedules.length > 0 ? "Regenerate schedule" : "Generate schedule"}
                    </Button>
                  ) : null}
                </div>
              </div>

              {!contract.customerSigned && effectiveRepaymentSchedules.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-12 text-center">
                  <div className="rounded-full bg-muted p-3 text-muted-foreground">
                    <CalendarCheck className="size-6" />
                  </div>
                  <h4 className="mt-3 text-sm font-semibold text-foreground">Customer signature pending</h4>
                  <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                    Repayment schedules are generated once customer sign-off is confirmed. Click &quot;Customer signed — generate schedule&quot; or &quot;Generate schedule&quot; to calculate the monthly rental installment plan.
                  </p>
                </div>
              ) : repaymentScheduleQ.isLoading ? (
                <p className="text-sm text-muted-foreground">Loading repayment schedule…</p>
              ) : effectiveRepaymentSchedules.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No repayment schedule entries generated yet. Click &quot;Generate schedule&quot; above to create them.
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
                          <th className="px-4 py-3 text-right">Rent Amount</th>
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

          <TabsContent value="services" className="mt-0 focus-visible:ring-0">
            <SmallServicesSection
              entityType="RENTAL"
              entityId={contractId}
              onInvoiceCreated={() => {
                void invoicesQ.refetch();
              }}
            />
          </TabsContent>
        </Tabs>
      )}

      <ConfirmAlertModal
        open={duplicateConfirmOpen}
        onOpenChange={setDuplicateConfirmOpen}
        title="Duplicate rental contract?"
        description="Creates a copy you can adjust before billing."
        confirmLabel="Duplicate"
        onConfirm={async () => {
          if (contractId == null) return;
          try {
            const dup = await duplicateMut.mutateAsync({ id: contractId });
            showToast.success({ title: "Contract duplicated" });
            navigate(`/rental-service/${dup.id}`);
          } catch (e) {
            showToast.error({
              title: "Duplicate failed",
              description: e instanceof Error ? e.message : "Unknown error",
            });
          } finally {
            setDuplicateConfirmOpen(false);
          }
        }}
      />

      <ConfirmAlertModal
        open={pendingDelete}
        onOpenChange={setPendingDelete}
        title={contractId != null ? `Delete rental contract #${contractId}?` : "Delete rental contract?"}
        description="The contract will be soft-deleted and removed from lists. Linked tax invoices are not deleted."
        destructive
        confirmLabel="Delete"
        pending={deleteMut.isPending}
        onConfirm={async () => {
          if (contractId == null) return;
          try {
            await deleteMut.mutateAsync(contractId);
            showToast.success({ title: "Rental contract deleted" });
            navigate("/rental-service", { replace: true });
          } catch (e) {
            showToast.error({
              title: "Delete failed",
              description: e instanceof Error ? e.message : "Unknown error",
            });
          } finally {
            setPendingDelete(false);
          }
        }}
      />

      <Dialog open={feeEditOpen} onOpenChange={setFeeEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit maintenance fee split</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <Input value={customerFeeDraft} onChange={(e) => setCustomerFeeDraft(e.target.value)} placeholder="Customer %" />
            <Input value={ownerFeeDraft} onChange={(e) => setOwnerFeeDraft(e.target.value)} placeholder="Owner %" />
          </div>
          <DialogFooter>
            <Button
              type="button"
              onClick={async () => {
                const c = contractQ.data;
                if (!c || editingFeeIndex == null) return;
                const customer = Number(customerFeeDraft);
                const owner = Number(ownerFeeDraft);
                const current = c.maintenanceRequestFees ?? [];
                const target = current[editingFeeIndex];
                if (!target?.feeTypeId) return;
                const next = current.map((row, idx) =>
                  idx === editingFeeIndex
                    ? { feeTypeId: Number(target.feeTypeId), customerFeePercentage: customer, ownerFeePercentage: owner }
                    : {
                        feeTypeId: Number(row.feeTypeId ?? 0),
                        customerFeePercentage: Number(row.customerFeePercentage ?? 0),
                        ownerFeePercentage: Number(row.ownerFeePercentage ?? 0),
                      },
                );
                await persistMaintenanceFees(next, "Fee updated");
                setFeeEditOpen(false);
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={feeCreateOpen} onOpenChange={setFeeCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add maintenance fee</DialogTitle>
          </DialogHeader>
          <MaintenanceRequestFeeTypeCombobox
            apis={frmApis}
            value={newFeeTypeId}
            onSelect={(row) => setNewFeeTypeId(row.id)}
          />
          <Input value={newCustomerFeeDraft} onChange={(e) => setNewCustomerFeeDraft(e.target.value)} placeholder="Customer %" />
          <Input value={newOwnerFeeDraft} onChange={(e) => setNewOwnerFeeDraft(e.target.value)} placeholder="Owner %" />
          <DialogFooter>
            <Button
              type="button"
              onClick={async () => {
                const c = contractQ.data;
                if (!c || newFeeTypeId == null) return;
                const next = [
                  ...(c.maintenanceRequestFees ?? []).map((row) => ({
                    feeTypeId: Number(row.feeTypeId ?? 0),
                    customerFeePercentage: Number(row.customerFeePercentage ?? 0),
                    ownerFeePercentage: Number(row.ownerFeePercentage ?? 0),
                  })),
                  {
                    feeTypeId: newFeeTypeId,
                    customerFeePercentage: Number(newCustomerFeeDraft),
                    ownerFeePercentage: Number(newOwnerFeeDraft),
                  },
                ];
                await persistMaintenanceFees(next, "Fee added");
                setFeeCreateOpen(false);
              }}
            >
              Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
