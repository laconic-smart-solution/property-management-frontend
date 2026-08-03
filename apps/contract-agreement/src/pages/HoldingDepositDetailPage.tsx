import { usePermissionAuthorization } from "@repo/admin-access";
import { Button, ConfirmAlertModal, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, showToast } from "@repo/ui";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@contract-agreement/components/PageHeader";
import { holdingDepositPermissionCodesFor } from "@contract-agreement/lib/holding-deposit-permissions";
import {
  buildCreateContractSearchParamsFromHda,
} from "@contract-agreement/features/contracts/ContractHoldingDepositBanner";
import { getHoldingDepositPdfBlob } from "@contract-agreement/shared/api/holding-deposit-api";
import {
  useAddHoldingDepositExtension,
  useConvertHoldingDeposit,
  useForfeitHoldingDeposit,
  useHoldingDepositDetail,
  useSubmitHoldingDeposit,
} from "@contract-agreement/shared/queries/holding-deposit.query";
import type {
  HoldingDepositApplyOnSign,
  HoldingDepositLedgerEntryDto,
  HoldingDepositLinkedContractSummaryDto,
  HoldingDepositPaymentMethod,
} from "@contract-agreement/shared/types/holding-deposit.types";
import {
  holdingDepositEditPath,
  holdingDepositListPath,
} from "@contract-agreement/lib/holding-deposit-paths";

function parseId(s: string | undefined): number | null {
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 1) return null;
  return n;
}

function fmtDate(v?: string | null) {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleDateString();
}

function fmtValue(v?: string | number | null) {
  if (v == null) return "—";
  const s = String(v).trim();
  return s.length > 0 ? s : "—";
}

function DetailItem({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <p>
      <span className="text-muted-foreground">{label}:</span> {fmtValue(value)}
    </p>
  );
}

function fmtMoney(v?: number | null) {
  if (v == null || !Number.isFinite(Number(v))) return "—";
  return `${Number(v).toLocaleString()} THB`;
}

function LinkedContractCard({
  title,
  contract,
  detailPath,
}: {
  title: string;
  contract: HoldingDepositLinkedContractSummaryDto;
  detailPath: string;
}) {
  return (
    <div className="rounded-lg border border-stone-200 p-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-medium">{title} #{contract.id}</p>
        <Link to={detailPath} className="text-xs font-medium text-primary hover:underline">
          View contract
        </Link>
      </div>
      <p className="text-muted-foreground mt-1">
        Period: {fmtDate(contract.contractStartDate)} → {fmtDate(contract.contractEndDate)}
      </p>
      <p className="text-muted-foreground">
        Billing: {fmtValue(contract.billingCycle)} · Agreed: {fmtMoney(contract.agreedPaymentAmountThb)}
        {contract.securityDepositThb != null ? ` · Deposit: ${fmtMoney(contract.securityDepositThb)}` : ""}
      </p>
    </div>
  );
}

export type HoldingDepositDetailPageProps = {
  agreementId?: number;
  /** Hide shell navigation; use onClose / onEdit instead of leaving the page. */
  embedded?: boolean;
  onClose?: () => void;
  onEdit?: (agreementId: number) => void;
};

export function HoldingDepositDetailPage({
  agreementId: agreementIdProp,
  embedded = false,
  onClose,
  onEdit,
}: HoldingDepositDetailPageProps = {}) {
  const navigate = useNavigate();
  const { hasSomePermission, isLoading: permsLoading } = usePermissionAuthorization();
  const { agreementId: agreementIdParam } = useParams<{ agreementId: string }>();
  const agreementId = agreementIdProp ?? parseId(agreementIdParam);
  const canRead = !permsLoading && hasSomePermission(holdingDepositPermissionCodesFor("read"));
  const canUpdate = !permsLoading && hasSomePermission(holdingDepositPermissionCodesFor("update"));
  const canSubmit = !permsLoading && hasSomePermission(holdingDepositPermissionCodesFor("submit"));
  const canAddExtension =
    !permsLoading && hasSomePermission(holdingDepositPermissionCodesFor("extensionCreate"));
  const canCreateServiceContract =
    !permsLoading && hasSomePermission(["contract-agreement.service-contract.create"]);
  const canCreateRentalContract =
    !permsLoading && hasSomePermission(["rental-service.rental-contract.create"]);
  const detailQ = useHoldingDepositDetail(agreementId, { enabled: canRead });
  const addExtensionMut = useAddHoldingDepositExtension();
  const submitMut = useSubmitHoldingDeposit();
  const convertMut = useConvertHoldingDeposit();
  const forfeitMut = useForfeitHoldingDeposit();

  const [newHoldEndDate, setNewHoldEndDate] = useState("");
  const [extensionFeeAmount, setExtensionFeeAmount] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<HoldingDepositPaymentMethod>("BANK_TRANSFER");
  const [ref, setRef] = useState("");

  const agreement = detailQ.data;
  const canExtend = useMemo(
    () =>
      canAddExtension &&
      agreement != null &&
      agreement.status !== "CANCELLED" &&
      agreement.status !== "FORFEITED",
    [agreement, canAddExtension],
  );
  const canExportPdf = canRead && agreement != null && agreement.status === "ACTIVE";
  const canSubmitDraft = canSubmit && agreement != null && agreement.status === "DRAFT";
  const canResolve = canUpdate && agreement != null && agreement.status === "ACTIVE";
  const canCreateContract =
    agreement != null &&
    agreement.status === "ACTIVE" &&
    agreement.customerUserId != null &&
    agreement.customerUserId > 0 &&
    agreement.entityType === "UNIT" &&
    agreement.entityId != null &&
    agreement.entityId > 0 &&
    (canCreateServiceContract || canCreateRentalContract);

  const [createContractDialogOpen, setCreateContractDialogOpen] = useState(false);

  const createContractSearchParams = useMemo(() => {
    if (!agreement || !canCreateContract) return "";
    return buildCreateContractSearchParamsFromHda(agreement);
  }, [agreement, canCreateContract]);

  const onCreateServiceContract = () => {
    if (!createContractSearchParams) return;
    navigate(`/contracts/new?${createContractSearchParams}`);
  };

  const onCreateRentalContract = () => {
    if (!createContractSearchParams) return;
    navigate(`/rental-service/new?${createContractSearchParams}`);
  };

  const [applyOnSign, setApplyOnSign] = useState<HoldingDepositApplyOnSign>("FIRST_MONTH_RENT");
  const [applyOnSignOther, setApplyOnSignOther] = useState("");
  const [confirm, setConfirm] = useState<
    | null
    | "submit"
    | "convert"
    | "forfeit"
    | "previewPdf"
    | "downloadPdf"
    | "addExtension"
  >(null);

  const onPreviewPdf = async () => {
    if (!agreementId || !canExportPdf) return;
    try {
      const blob = await getHoldingDepositPdfBlob(agreementId, { download: false });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      showToast.error({ title: "Could not preview PDF", description: e instanceof Error ? e.message : "Unknown error" });
    }
  };

  const onDownloadPdf = async () => {
    if (!agreementId || !canExportPdf) return;
    try {
      const blob = await getHoldingDepositPdfBlob(agreementId, { download: true });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${agreement?.documentRef || `holding-deposit-${agreementId}`}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2_000);
    } catch (e) {
      showToast.error({ title: "Could not download PDF", description: e instanceof Error ? e.message : "Unknown error" });
    }
  };

  const onAddExtension = async () => {
    if (!agreementId || !newHoldEndDate) return;
    try {
      await addExtensionMut.mutateAsync({
        id: agreementId,
        body: {
          newHoldEndDate,
          extensionFeeAmount: extensionFeeAmount ? Number(extensionFeeAmount) : null,
          extensionFeePaymentMethod: paymentMethod,
          extensionFeeTransferReference: ref || null,
        },
      });
      setNewHoldEndDate("");
      setExtensionFeeAmount("");
      setRef("");
      showToast.success({ title: "Extension added" });
    } catch (e) {
      showToast.error({ title: "Could not add extension", description: e instanceof Error ? e.message : "Unknown error" });
    }
  };

  const onSubmit = async () => {
    if (!agreementId || !canSubmit) return;
    try {
      await submitMut.mutateAsync(agreementId);
      showToast.success({ title: "Submitted", description: "Unit is now On Hold." });
    } catch (e) {
      showToast.error({ title: "Could not submit", description: e instanceof Error ? e.message : "Unknown error" });
    }
  };

  const onConvert = async () => {
    if (!agreementId || !canResolve) return;
    try {
      await convertMut.mutateAsync({
        id: agreementId,
        body: { applyOnSign, applyOnSignOther: applyOnSign === "OTHER" ? applyOnSignOther || null : null },
      });
      showToast.success({ title: "Converted", description: "Holding deposit has been applied and unit released." });
    } catch (e) {
      showToast.error({ title: "Could not convert", description: e instanceof Error ? e.message : "Unknown error" });
    }
  };

  const onForfeit = async () => {
    if (!agreementId || !canResolve) return;
    try {
      await forfeitMut.mutateAsync({ id: agreementId });
      showToast.success({ title: "Forfeited", description: "Holding deposit has been recognized as income and unit released." });
    } catch (e) {
      showToast.error({ title: "Could not forfeit", description: e instanceof Error ? e.message : "Unknown error" });
    }
  };

  const ledgerRows: HoldingDepositLedgerEntryDto[] = useMemo(() => {
    const rows = agreement?.ledgerEntries ?? [];
    return Array.isArray(rows) ? rows.filter((r): r is HoldingDepositLedgerEntryDto => r != null) : [];
  }, [agreement?.ledgerEntries]);

  const linkedServiceContracts = useMemo(
    () => (agreement?.linkedServiceContracts ?? []).filter((c) => c?.id != null),
    [agreement?.linkedServiceContracts],
  );
  const linkedRentalContracts = useMemo(
    () => (agreement?.linkedRentalContracts ?? []).filter((c) => c?.id != null),
    [agreement?.linkedRentalContracts],
  );
  const hasLinkedContracts = linkedServiceContracts.length > 0 || linkedRentalContracts.length > 0;

  const actionButtons = (
    <div className="flex flex-wrap gap-2">
      {agreementId && canUpdate ? (
        <Button
          type="button"
          variant="outline"
          className="border-primary/50 text-primary hover:bg-primary/10 hover:text-primary"
          onClick={() => {
            if (embedded) onEdit?.(agreementId);
            else navigate(holdingDepositEditPath(agreementId));
          }}
        >
          Edit
        </Button>
      ) : null}
      {canSubmitDraft ? (
        <Button type="button" onClick={() => setConfirm("submit")} disabled={submitMut.isPending}>
          {submitMut.isPending ? "Submitting…" : "Submit (Hold unit)"}
        </Button>
      ) : null}
      {canCreateContract ? (
        <Button type="button" variant="secondary" onClick={() => setCreateContractDialogOpen(true)}>
          Create contract
        </Button>
      ) : null}
      {canResolve ? (
        <>
          <Button
            type="button"
            variant="outline"
            className="border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setConfirm("forfeit")}
            disabled={forfeitMut.isPending}
          >
            {forfeitMut.isPending ? "Forfeiting…" : "Forfeit"}
          </Button>
          <Button type="button" onClick={() => setConfirm("convert")} disabled={convertMut.isPending}>
            {convertMut.isPending ? "Converting…" : "Convert (Sign)"}
          </Button>
        </>
      ) : null}
      {canExportPdf ? (
        <>
          <Button
            type="button"
            variant="outline"
            className="border-sky-500/50 text-sky-700 hover:bg-sky-50 hover:text-sky-800"
            onClick={() => setConfirm("previewPdf")}
          >
            Preview PDF
          </Button>
          <Button
            type="button"
            variant="outline"
            className="border-sky-500/50 text-sky-700 hover:bg-sky-50 hover:text-sky-800"
            onClick={() => setConfirm("downloadPdf")}
          >
            Download PDF
          </Button>
        </>
      ) : null}
      {embedded && onClose ? (
        <Button
          type="button"
          variant="outline"
          className="border-stone-300 text-stone-600 hover:bg-stone-50 hover:text-stone-800"
          onClick={onClose}
        >
          Close
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className={embedded ? "mx-auto max-w-5xl space-y-6" : "mx-auto max-w-5xl space-y-6 p-4 sm:p-6"}>
      {!embedded ? (
        <PageHeader
          breadcrumbs={[
            { label: "Holding deposit agreements", to: holdingDepositListPath() },
            { label: agreement?.documentRef || "Detail" },
          ]}
          title={agreement?.documentRef || "Holding Deposit Agreement"}
          description="Legal snapshot and extension history."
          actions={actionButtons}
        />
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                {agreement?.documentRef || "Holding Deposit Agreement"}
              </h2>
              <p className="text-sm text-muted-foreground">Legal snapshot and extension history.</p>
            </div>
            {actionButtons}
          </div>
        </div>
      )}

      {!permsLoading && !canRead ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          You do not have permission to view this holding deposit agreement.
        </div>
      ) : null}
      {detailQ.isLoading ? <p className="text-sm text-muted-foreground">Loading agreement…</p> : null}
      {detailQ.isError ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          Could not load agreement detail.
        </div>
      ) : null}

      {agreement ? (
        <>
          <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold">Summary</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <p><span className="text-muted-foreground">Status:</span> <strong>{agreement.status ?? "—"}</strong></p>
              <p><span className="text-muted-foreground">Agreement date:</span> {fmtDate(agreement.agreementDate)}</p>
              <p><span className="text-muted-foreground">Customer:</span> {agreement.customerFullName || "—"}</p>
              <p><span className="text-muted-foreground">Unit:</span> {agreement.unitName || "—"}</p>
              <p><span className="text-muted-foreground">Hold period:</span> {fmtDate(agreement.holdStartDate)} → {fmtDate(agreement.holdEndDate)}</p>
              <p><span className="text-muted-foreground">Deposit amount:</span> {agreement.depositAmount != null ? Number(agreement.depositAmount).toLocaleString() : "—"}</p>
            </div>
            {canResolve ? (
              <div className="mt-4 grid gap-3 rounded-lg border border-stone-200 bg-stone-50 p-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm text-muted-foreground">Apply on sign</label>
                  <select
                    className="h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-sm"
                    value={applyOnSign}
                    onChange={(e) => setApplyOnSign(e.target.value as HoldingDepositApplyOnSign)}
                  >
                    <option value="FIRST_MONTH_RENT">First month rent</option>
                    <option value="SECURITY_DEPOSIT">Security deposit</option>
                    <option value="FULL_REFUND">Full refund</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm text-muted-foreground">Other (if applicable)</label>
                  <Input
                    value={applyOnSignOther}
                    disabled={applyOnSign !== "OTHER"}
                    onChange={(e) => setApplyOnSignOther(e.target.value)}
                    placeholder={applyOnSign === "OTHER" ? "Describe application" : "—"}
                  />
                </div>
              </div>
            ) : null}
          </section>

          {hasLinkedContracts ? (
            <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
              <h2 className="text-base font-semibold">Linked contracts</h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Service or rental contracts created from this holding deposit agreement.
              </p>
              <div className="mt-3 space-y-2">
                {linkedServiceContracts.map((contract) => (
                  <LinkedContractCard
                    key={`service-${contract.id}`}
                    title="Service contract"
                    contract={contract}
                    detailPath={`/contracts/${contract.id}`}
                  />
                ))}
                {linkedRentalContracts.map((contract) => (
                  <LinkedContractCard
                    key={`rental-${contract.id}`}
                    title="Rental contract"
                    contract={contract}
                    detailPath={`/rental-service/${contract.id}`}
                  />
                ))}
              </div>
            </section>
          ) : null}

          <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold">Money movement</h2>
            {ledgerRows.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No ledger entries yet.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {ledgerRows.map((row) => (
                  <div key={row.id} className="rounded-lg border border-stone-200 p-3 text-sm">
                    <p className="font-medium">{fmtValue(row.entryType)}</p>
                    <p className="text-muted-foreground">
                      {fmtValue(row.occurredAt)} · {fmtValue(row.account)}
                    </p>
                    <p className="text-muted-foreground">
                      Debit: {row.debitAmount != null ? Number(row.debitAmount).toLocaleString() : "—"} · Credit:{" "}
                      {row.creditAmount != null ? Number(row.creditAmount).toLocaleString() : "—"} {row.currencyCode ?? ""}
                    </p>
                    {row.notes ? <p className="mt-1 text-muted-foreground">{row.notes}</p> : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold">Customer and unit details</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-stone-200 p-3 text-sm">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="font-medium">Customer</h3>
                  {agreement.customerUserId != null && agreement.customerUserId > 0 ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="border-sky-500/50 text-sky-700 hover:bg-sky-50 hover:text-sky-800"
                      asChild
                    >
                      <Link to={`/tenants/${agreement.customerUserId}`}>View detail</Link>
                    </Button>
                  ) : null}
                </div>
                <div className="space-y-1">
                  <DetailItem label="Full name" value={agreement.customerFullName} />
                  <DetailItem label="Type" value={agreement.customerType} />
                  <DetailItem label="Email" value={agreement.customerEmail} />
                  <DetailItem label="Phone" value={agreement.customerPhone} />
                  <DetailItem label="Company reg no." value={agreement.customerCompanyRegistrationNo} />
                  <DetailItem label="Address" value={agreement.customerAddress} />
                </div>
              </div>
              <div className="rounded-lg border border-stone-200 p-3 text-sm">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="font-medium">Unit</h3>
                  {agreement.entityType === "UNIT" && agreement.entityId != null && agreement.entityId > 0 ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="border-sky-500/50 text-sky-700 hover:bg-sky-50 hover:text-sky-800"
                      asChild
                    >
                      <Link to={`/properties/units/${agreement.entityId}`}>View detail</Link>
                    </Button>
                  ) : null}
                </div>
                <div className="space-y-1">
                  <DetailItem label="Entity type" value={agreement.entityType} />
                  <DetailItem label="Project" value={agreement.projectName} />
                  <DetailItem label="Building" value={agreement.buildingName} />
                  <DetailItem label="Floor" value={agreement.floorName} />
                  <DetailItem label="Unit" value={agreement.unitName} />
                  <DetailItem label="Unit type" value={agreement.unitType} />
                  <DetailItem label="Unit size (sqm)" value={agreement.unitSizeSqm} />
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold">Extension addendum</h2>
            {!canExtend ? (
              <p className="mt-3 text-sm text-muted-foreground">Extensions are disabled for the current agreement status.</p>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-sm text-muted-foreground">New hold end date</label>
                  <Input type="date" value={newHoldEndDate} onChange={(e) => setNewHoldEndDate(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-muted-foreground">Extension fee</label>
                  <Input type="number" value={extensionFeeAmount} onChange={(e) => setExtensionFeeAmount(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-muted-foreground">Payment method</label>
                  <select
                    className="h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-sm"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as HoldingDepositPaymentMethod)}
                  >
                    <option value="CASH">Cash</option>
                    <option value="BANK_TRANSFER">Bank transfer</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm text-muted-foreground">Reference</label>
                  <Input value={ref} onChange={(e) => setRef(e.target.value)} />
                </div>
                <div className="sm:col-span-4">
                  <Button type="button" disabled={addExtensionMut.isPending} onClick={() => setConfirm("addExtension")}>
                    {addExtensionMut.isPending ? "Adding extension…" : "Add extension"}
                  </Button>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold">Extension history</h2>
            {(agreement.extensions ?? []).length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No extensions yet.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {(agreement.extensions ?? []).map((ext) => (
                  <div key={ext.id} className="rounded-lg border border-stone-200 p-3 text-sm">
                    <p className="font-medium">Extension #{ext.extensionNumber ?? "—"}</p>
                    <p className="text-muted-foreground">
                      {fmtDate(ext.originalHoldEndDate)} → {fmtDate(ext.newHoldEndDate)} ({ext.additionalDays ?? "—"} day(s))
                    </p>
                    <p className="text-muted-foreground">
                      Fee: {ext.extensionFeeAmount != null ? Number(ext.extensionFeeAmount).toLocaleString() : "—"} · {ext.extensionFeePaymentMethod ?? "—"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}

      <ConfirmAlertModal
        open={confirm != null}
        onOpenChange={(open: boolean) => !open && setConfirm(null)}
        title={
          confirm === "submit"
            ? "Submit holding deposit?"
            : confirm === "convert"
              ? "Convert holding deposit (sign)?"
              : confirm === "forfeit"
                ? "Forfeit holding deposit?"
                : confirm === "previewPdf"
                  ? "Preview PDF?"
                  : confirm === "downloadPdf"
                    ? "Download PDF?"
                    : "Confirm action"
        }
        description={
          confirm === "submit"
            ? "This will set the agreement to ACTIVE and put the unit ON HOLD."
            : confirm === "convert"
              ? "This will mark the agreement as SIGNED, apply the holding deposit, and release the unit."
              : confirm === "forfeit"
                ? "This will mark the agreement as FORFEITED, recognize income, and release the unit."
                : confirm === "previewPdf"
                  ? "Open the PDF in a new tab."
                  : confirm === "downloadPdf"
                    ? "Download the PDF file."
                    : undefined
        }
        confirmLabel={
          confirm === "submit"
            ? "Submit"
            : confirm === "convert"
              ? "Convert"
              : confirm === "forfeit"
                ? "Forfeit"
            : confirm === "addExtension"
              ? "Add extension"
                : confirm === "downloadPdf"
                  ? "Download"
                  : "Continue"
        }
        destructive={confirm === "forfeit"}
        pending={
          confirm === "submit"
            ? submitMut.isPending
            : confirm === "convert"
              ? convertMut.isPending
              : confirm === "forfeit"
                ? forfeitMut.isPending
            : confirm === "addExtension"
              ? addExtensionMut.isPending
                : false
        }
        onConfirm={async () => {
          if (confirm === "submit") await onSubmit();
          if (confirm === "convert") await onConvert();
          if (confirm === "forfeit") await onForfeit();
          if (confirm === "previewPdf") await onPreviewPdf();
          if (confirm === "downloadPdf") await onDownloadPdf();
          if (confirm === "addExtension") await onAddExtension();
        }}
      />

      <Dialog open={createContractDialogOpen} onOpenChange={setCreateContractDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create contract from holding deposit</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Choose whether to create a service contract or a rental service contract. Customer, unit, and holding
            deposit agreement will be prefilled.
          </p>
          <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-start">
            {canCreateServiceContract ? (
              <Button type="button" onClick={onCreateServiceContract}>
                Create service contract
              </Button>
            ) : null}
            {canCreateRentalContract ? (
              <Button type="button" variant="secondary" onClick={onCreateRentalContract}>
                Create rental service contract
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
