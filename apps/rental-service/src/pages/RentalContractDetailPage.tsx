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
import { ArrowLeft, Copy, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@rental-service/components/PageHeader";
import { MaintenanceRequestFeesDetailSection } from "@rental-service/features/contracts/MaintenanceRequestFeesDetailSection";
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
          canExportPdf && canRead ? (
            <>
              <Button type="button" variant="outline" size="sm" onClick={() => void previewRentalContractAdditionalFormPdf(apis, contractId)}>
                Preview PDF
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => void downloadRentalContractAdditionalFormPdf(apis, contractId)}>
                Download PDF
              </Button>
            </>
          ) : null
        }
      />

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link to="/rental-service">
            <ArrowLeft className="mr-1 size-3.5" />
            Back
          </Link>
        </Button>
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
      </div>

      {contractQ.isLoading ? (
        <Skeleton className="h-40 w-full rounded-lg" />
      ) : contractQ.isError || !contract ? (
        <ErrorState variant="muted" title="Could not load contract" description={contractQ.error instanceof Error ? contractQ.error.message : "Unknown error"} />
      ) : (
        <Tabs defaultValue="overview" className="w-full min-w-0 space-y-4">
          <TabsList className="inline-flex h-auto w-full max-w-xl flex-wrap justify-start gap-1 rounded-lg border border-border bg-muted/40 p-1">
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
