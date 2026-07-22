import { usePermissionAuthorization } from "@repo/admin-access";
import { Button, Input, Textarea, showToast } from "@repo/ui";
import type {
  PrtyBuildingListRow,
  PrtyFloorListRow,
  PrtyProjectListRow,
  PrtyUnitListRow,
} from "@contract-agreement/shared/api/lily-prty-api";
import {
  getCodeValueTypeById,
  getPrtyBuildingById,
  getPrtyFloorById,
  getPrtyProjectById,
  getPrtyUnitById,
} from "@contract-agreement/shared/api/lily-prty-api";
import { PageHeader } from "@contract-agreement/components/PageHeader";
import { getHoldingDepositPdfBlob } from "@contract-agreement/shared/api/holding-deposit-api";
import { ContractEntityCombobox } from "@contract-agreement/features/contracts/ContractEntityCombobox";
import { LilyUserCombobox } from "@contract-agreement/features/contracts/LilyUserCombobox";
import {
  useCreateHoldingDeposit,
  useHoldingDepositDetail,
  useSuggestedHoldingDepositDocumentRef,
  useSubmitHoldingDeposit,
  useUpdateHoldingDeposit,
} from "@contract-agreement/shared/queries/holding-deposit.query";
import type {
  HoldingDepositApplyOnSign,
  HoldingDepositCalculationBasis,
  HoldingDepositPaymentMethod,
  HoldingDepositUpsertBody,
} from "@contract-agreement/shared/types/holding-deposit.types";
import {
  holdingDepositDetailPath,
  holdingDepositListPath,
} from "@contract-agreement/lib/holding-deposit-paths";
import { holdingDepositPermissionCodesFor } from "@contract-agreement/lib/holding-deposit-permissions";
import type { ServiceContractPropertyEntityType } from "@repo/contract";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

function parseId(s: string | undefined): number | null {
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 1) return null;
  return n;
}

type EntityRow = PrtyProjectListRow | PrtyBuildingListRow | PrtyFloorListRow | PrtyUnitListRow;
type CustomerEditableField =
  | "customerFullName"
  | "customerEmail"
  | "customerPhone"
  | "customerNationalId"
  | "customerCompanyRegistrationNo"
  | "customerAddress";

const defaultForm: HoldingDepositUpsertBody = {
  documentRef: "",
  agreementDate: new Date().toISOString().slice(0, 10),
  landlordCompanyName: "ZenicHub Co., Ltd.",
  landlordRegistrationNo: "",
  landlordAddress: "Ocean Tower 1, Central Asoke, Bangkok",
  landlordRepresentativeName: "",
  landlordRepresentativePosition: "",
  customerType: "INDIVIDUAL",
  customerFullName: "",
  customerNationalId: "",
  customerCompanyRegistrationNo: "",
  customerAddress: "",
  customerPhone: "",
  customerEmail: "",
  entityType: "UNIT",
  entityId: null,
  projectName: "",
  buildingName: "",
  floorName: "",
  unitName: "",
  unitType: "",
  unitSizeSqm: null,
  monthlyRentAmount: null,
  monthlyRentAmountWords: "",
  depositAmount: null,
  depositAmountWords: "",
  depositCalculationBasis: "FIXED",
  depositDailyRateDays: null,
  depositPercentageRate: null,
  depositCalculatedAmount: null,
  paymentMethod: "BANK_TRANSFER",
  paymentMethodOther: "",
  paymentDate: new Date().toISOString().slice(0, 10),
  bankName: "",
  bankAccountName: "ZenicHub Co., Ltd.",
  bankAccountNo: "",
  bankTransferDate: new Date().toISOString().slice(0, 10),
  bankTransferReference: "",
  holdStartDate: "",
  holdEndDate: "",
  holdDays: null,
  applyOnSign: "FIRST_MONTH_RENT",
  applyOnSignOther: "",
  noRefundUnusedDays: true,
  reminderDays: 3,
  refundBusinessDays: 5,
  disputeResolutionDays: 30,
  maxExtensions: 2,
  maxTotalHoldDays: 60,
  status: "DRAFT",
};

function fullName(user?: { firstName?: string; lastName?: string }) {
  if (!user) return "";
  return [user.firstName?.trim(), user.lastName?.trim()].filter(Boolean).join(" ").trim();
}

function isBlank(value: string | null | undefined): boolean {
  return !value || value.trim() === "";
}

function SnapshotValue({ value, multiline = false }: { value?: string | number | null; multiline?: boolean }) {
  const text = value == null || String(value).trim() === "" ? "-" : String(value);
  return (
    <div
      className={[
        "min-h-10 rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-800",
        multiline ? "whitespace-pre-wrap" : "truncate",
      ].join(" ")}
      title={text}
    >
      {text}
    </div>
  );
}

export type HoldingDepositFormPageProps = {
  agreementId?: number;
  /** Hide shell navigation; use onCancel / onSuccess instead of leaving the page. */
  embedded?: boolean;
  onCancel?: () => void;
  onSuccess?: (savedId: number) => void;
};

export function HoldingDepositFormPage({
  agreementId: agreementIdProp,
  embedded = false,
  onCancel,
  onSuccess,
}: HoldingDepositFormPageProps = {}) {
  const navigate = useNavigate();
  const { hasSomePermission, isLoading: permsLoading } = usePermissionAuthorization();
  const { agreementId: agreementIdParam } = useParams<{ agreementId: string }>();
  const agreementId = agreementIdProp ?? parseId(agreementIdParam);
  const isEdit = agreementId != null;
  const canCreate = !permsLoading && hasSomePermission(holdingDepositPermissionCodesFor("create"));
  const canUpdate = !permsLoading && hasSomePermission(holdingDepositPermissionCodesFor("update"));
  const canSubmitAgreement =
    !permsLoading && hasSomePermission(holdingDepositPermissionCodesFor("submit"));
  const canRead = !permsLoading && hasSomePermission(holdingDepositPermissionCodesFor("read"));
  const mayEditForm = isEdit ? canUpdate : canCreate;

  const detailQ = useHoldingDepositDetail(agreementId, { enabled: isEdit && canRead });
  const docRefQ = useSuggestedHoldingDepositDocumentRef({ enabled: !isEdit && canCreate });
  const createMut = useCreateHoldingDeposit();
  const updateMut = useUpdateHoldingDeposit();
  const submitMut = useSubmitHoldingDeposit();

  const [form, setForm] = useState<HoldingDepositUpsertBody>(defaultForm);
  const [savingMode, setSavingMode] = useState<"draft" | "submit" | null>(null);
  const [editableCustomer, setEditableCustomer] = useState<Record<CustomerEditableField, boolean>>({
    customerFullName: true,
    customerEmail: true,
    customerPhone: true,
    customerNationalId: true,
    customerCompanyRegistrationNo: true,
    customerAddress: true,
  });

  useEffect(() => {
    if (isEdit) return;
    const nextRef = docRefQ.data?.trim();
    if (!nextRef) return;
    setForm((prev) => {
      if ((prev.documentRef ?? "").trim()) return prev;
      return { ...prev, documentRef: nextRef };
    });
  }, [docRefQ.data, isEdit]);

  useEffect(() => {
    if (!detailQ.data) return;
    const d = detailQ.data;
    setForm((prev) => ({
      ...prev,
      organizationId: d.organizationId ?? undefined,
      documentRef: d.documentRef ?? prev.documentRef,
      agreementDate: d.agreementDate ?? prev.agreementDate,
      customerUserId: d.customerUserId ?? null,
      landlordCompanyName: d.landlordCompanyName ?? prev.landlordCompanyName,
      landlordRegistrationNo: d.landlordRegistrationNo ?? prev.landlordRegistrationNo,
      landlordAddress: d.landlordAddress ?? prev.landlordAddress,
      landlordRepresentativeName: d.landlordRepresentativeName ?? prev.landlordRepresentativeName,
      landlordRepresentativePosition: d.landlordRepresentativePosition ?? prev.landlordRepresentativePosition,
      customerType: d.customerType ?? prev.customerType,
      customerFullName: d.customerFullName ?? prev.customerFullName,
      customerNationalId: d.customerNationalId ?? prev.customerNationalId,
      customerCompanyRegistrationNo: d.customerCompanyRegistrationNo ?? prev.customerCompanyRegistrationNo,
      customerAddress: d.customerAddress ?? prev.customerAddress,
      customerPhone: d.customerPhone ?? prev.customerPhone,
      customerEmail: d.customerEmail ?? prev.customerEmail,
      entityType: d.entityType ?? prev.entityType,
      entityId: d.entityId ?? null,
      projectName: d.projectName ?? prev.projectName,
      buildingName: d.buildingName ?? prev.buildingName,
      floorName: d.floorName ?? prev.floorName,
      unitName: d.unitName ?? prev.unitName,
      unitType: d.unitType ?? prev.unitType,
      unitSizeSqm: d.unitSizeSqm ?? prev.unitSizeSqm,
      monthlyRentAmount: d.monthlyRentAmount ?? prev.monthlyRentAmount,
      monthlyRentAmountWords: d.monthlyRentAmountWords ?? prev.monthlyRentAmountWords,
      depositAmount: d.depositAmount ?? prev.depositAmount,
      depositAmountWords: d.depositAmountWords ?? prev.depositAmountWords,
      depositCalculationBasis: d.depositCalculationBasis ?? prev.depositCalculationBasis,
      depositDailyRateDays: d.depositDailyRateDays ?? prev.depositDailyRateDays,
      depositPercentageRate: d.depositPercentageRate ?? prev.depositPercentageRate,
      depositCalculatedAmount: d.depositCalculatedAmount ?? prev.depositCalculatedAmount,
      paymentMethod: d.paymentMethod ?? prev.paymentMethod,
      paymentMethodOther: d.paymentMethodOther ?? prev.paymentMethodOther,
      paymentDate: d.paymentDate ?? prev.paymentDate,
      bankName: d.bankName ?? prev.bankName,
      bankAccountName: d.bankAccountName ?? prev.bankAccountName,
      bankAccountNo: d.bankAccountNo ?? prev.bankAccountNo,
      bankTransferDate: d.bankTransferDate ?? prev.bankTransferDate,
      bankTransferReference: d.bankTransferReference ?? prev.bankTransferReference,
      holdStartDate: d.holdStartDate ?? prev.holdStartDate,
      holdEndDate: d.holdEndDate ?? prev.holdEndDate,
      holdDays: d.holdDays ?? prev.holdDays,
      applyOnSign: d.applyOnSign ?? prev.applyOnSign,
      applyOnSignOther: d.applyOnSignOther ?? prev.applyOnSignOther,
      noRefundUnusedDays: d.noRefundUnusedDays ?? prev.noRefundUnusedDays,
      reminderDays: d.reminderDays ?? prev.reminderDays,
      refundBusinessDays: d.refundBusinessDays ?? prev.refundBusinessDays,
      disputeResolutionDays: d.disputeResolutionDays ?? prev.disputeResolutionDays,
      maxExtensions: d.maxExtensions ?? prev.maxExtensions,
      maxTotalHoldDays: d.maxTotalHoldDays ?? prev.maxTotalHoldDays,
      status: d.status ?? "DRAFT",
    }));
    setEditableCustomer({
      customerFullName: isBlank(d.customerFullName),
      customerEmail: isBlank(d.customerEmail),
      customerPhone: isBlank(d.customerPhone),
      customerNationalId: isBlank(d.customerNationalId),
      customerCompanyRegistrationNo: isBlank(d.customerCompanyRegistrationNo),
      customerAddress: isBlank(d.customerAddress),
    });
  }, [detailQ.data]);

  const entityKind = ((form.entityType as ServiceContractPropertyEntityType) || "UNIT") as ServiceContractPropertyEntityType;

  const isBusy = createMut.isPending || updateMut.isPending || submitMut.isPending;

  const setField = <K extends keyof HoldingDepositUpsertBody>(key: K, value: HoldingDepositUpsertBody[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const hydrateEntitySnapshot = async (kind: ServiceContractPropertyEntityType, id: number, row: EntityRow) => {
    try {
      if (kind === "PROJECT") {
        const p = await getPrtyProjectById(id);
        setForm((prev) => ({
          ...prev,
          projectName: p.name ?? prev.projectName,
          buildingName: "",
          floorName: "",
          unitName: "",
          unitType: "",
          unitSizeSqm: null,
        }));
        return;
      }
      if (kind === "BUILDING") {
        const b = await getPrtyBuildingById(id);
        setForm((prev) => ({
          ...prev,
          projectName: b.projectName ?? prev.projectName,
          buildingName: b.name ?? b.code ?? prev.buildingName,
          floorName: "",
          unitName: "",
          unitType: "",
          unitSizeSqm: null,
        }));
        return;
      }
      if (kind === "FLOOR") {
        const f = await getPrtyFloorById(id);
        const b = f.buildingId != null ? await getPrtyBuildingById(f.buildingId) : null;
        setForm((prev) => ({
          ...prev,
          projectName: b?.projectName ?? prev.projectName,
          buildingName: b?.name ?? b?.code ?? f.buildingCode ?? prev.buildingName,
          floorName: f.displayName ?? prev.floorName,
          unitName: "",
          unitType: "",
          unitSizeSqm: null,
        }));
        return;
      }
      const u = await getPrtyUnitById(id);
      const f = u.floorId != null ? await getPrtyFloorById(u.floorId) : null;
      const b = f?.buildingId != null ? await getPrtyBuildingById(f.buildingId) : null;
      const unitType = u.unitTypeId != null ? await getCodeValueTypeById(u.unitTypeId) : null;
      setForm((prev) => ({
        ...prev,
        projectName: b?.projectName ?? prev.projectName,
        buildingName: b?.name ?? b?.code ?? f?.buildingCode ?? prev.buildingName,
        unitName: u.name ?? u.code ?? prev.unitName,
        floorName: u.floorDisplayName ?? f?.displayName ?? prev.floorName,
        unitType: unitType?.type ?? "",
        unitSizeSqm: u.totalAreaSqm ?? prev.unitSizeSqm,
      }));
    } catch {
      // Keep optimistic row-level autofill only.
      setForm((prev) => ({
        ...prev,
        projectName:
          kind === "PROJECT"
            ? (row as PrtyProjectListRow).name ?? prev.projectName
            : kind === "BUILDING"
              ? (row as PrtyBuildingListRow).projectName ?? prev.projectName
              : prev.projectName,
        buildingName:
          kind === "BUILDING"
            ? (row as PrtyBuildingListRow).name ?? (row as PrtyBuildingListRow).code ?? prev.buildingName
            : prev.buildingName,
        floorName:
          kind === "FLOOR"
            ? (row as PrtyFloorListRow).displayName ?? prev.floorName
            : prev.floorName,
        unitName:
          kind === "UNIT"
            ? (row as PrtyUnitListRow).name ?? (row as PrtyUnitListRow).code ?? prev.unitName
            : "",
        unitType: kind === "UNIT" ? prev.unitType : "",
        unitSizeSqm: kind === "UNIT" ? prev.unitSizeSqm : null,
      }));
    }
  };

  const onSaveDraft = async () => {
    setSavingMode("draft");
    try {
      const payload: HoldingDepositUpsertBody = {
        ...form,
        status: "DRAFT",
        depositCalculatedAmount: calculatedDepositAmount,
      };
      const saved = isEdit && agreementId
        ? await updateMut.mutateAsync({ id: agreementId, body: payload })
        : await createMut.mutateAsync(payload);
      showToast.success({ title: "Draft saved" });
      if (embedded) onSuccess?.(saved.id);
      else navigate(holdingDepositDetailPath(saved.id), { replace: true });
    } catch (e) {
      showToast.error({ title: "Could not save draft", description: e instanceof Error ? e.message : "Unknown error" });
    } finally {
      setSavingMode(null);
    }
  };

  const onSubmit = async () => {
    setSavingMode("submit");
    try {
      const payload: HoldingDepositUpsertBody = {
        ...form,
        status: "DRAFT",
        depositCalculatedAmount: calculatedDepositAmount,
      };
      const saved = isEdit && agreementId
        ? await updateMut.mutateAsync({ id: agreementId, body: payload })
        : await createMut.mutateAsync(payload);
      await submitMut.mutateAsync(saved.id);
      showToast.success({ title: "Agreement submitted" });
      if (embedded) onSuccess?.(saved.id);
      else navigate(holdingDepositDetailPath(saved.id), { replace: true });
    } catch (e) {
      showToast.error({ title: "Could not submit agreement", description: e instanceof Error ? e.message : "Unknown error" });
    } finally {
      setSavingMode(null);
    }
  };

  const onPreviewPdf = async () => {
    if (!agreementId || form.status !== "ACTIVE") return;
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
    if (!agreementId || form.status !== "ACTIVE") return;
    try {
      const blob = await getHoldingDepositPdfBlob(agreementId, { download: true });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${form.documentRef || `holding-deposit-${agreementId}`}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2_000);
    } catch (e) {
      showToast.error({ title: "Could not download PDF", description: e instanceof Error ? e.message : "Unknown error" });
    }
  };

  const title = useMemo(() => (isEdit ? "Edit Holding Deposit Agreement" : "New Holding Deposit Agreement"), [isEdit]);
  const calculatedDepositAmount = useMemo(() => {
    const rent = form.monthlyRentAmount ?? 0;
    if (form.depositCalculationBasis === "PERCENTAGE") {
      const pct = form.depositPercentageRate ?? 0;
      if (!rent || !pct) return null;
      return Number(((rent * pct) / 100).toFixed(2));
    }
    if (form.depositCalculationBasis === "DAILY_RATE") {
      const days = form.depositDailyRateDays ?? 0;
      if (!rent || !days) return null;
      return Number(((rent / 30) * days).toFixed(2));
    }
    return form.depositAmount ?? null;
  }, [
    form.monthlyRentAmount,
    form.depositCalculationBasis,
    form.depositPercentageRate,
    form.depositDailyRateDays,
    form.depositAmount,
  ]);

  return (
    <div className={embedded ? "mx-auto max-w-5xl space-y-6" : "mx-auto max-w-5xl space-y-6 p-4 sm:p-6"}>
      {!embedded ? (
        <PageHeader
          breadcrumbs={[
            { label: "Holding deposit agreements", to: holdingDepositListPath() },
            { label: isEdit ? "Edit" : "New" },
          ]}
          title={title}
          description="Use customer/unit selectors to auto-fill agreement snapshots. Save as draft anytime, then submit when legal details are complete."
        />
      ) : (
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          <p className="text-sm text-muted-foreground">
            Use customer/unit selectors to auto-fill agreement snapshots. Save as draft anytime, then
            submit when legal details are complete.
          </p>
        </div>
      )}

      {!permsLoading && !mayEditForm ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          You do not have permission to {isEdit ? "edit" : "create"} holding deposit agreements.
        </div>
      ) : null}
      {detailQ.isError ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          Could not load agreement details.
        </div>
      ) : null}

      <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-base font-semibold">Document</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Document ref</label>
            <SnapshotValue value={form.documentRef} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Agreement date</label>
            <Input type="date" value={form.agreementDate ?? ""} onChange={(e) => setField("agreementDate", e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Status</label>
            <Input value={form.status ?? "DRAFT"} disabled />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-base font-semibold">Customer</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Customer user</label>
            <LilyUserCombobox
              value={typeof form.customerUserId === "number" ? form.customerUserId : null}
              onChange={(userId, user) => {
                const nextName = fullName(user);
                const nextEmail = user?.email ?? "";
                setForm((prev) => ({
                  ...prev,
                  customerUserId: userId,
                  customerFullName: nextName,
                  customerEmail: nextEmail,
                }));
                setEditableCustomer((prev) => ({
                  ...prev,
                  customerFullName: isBlank(nextName),
                  customerEmail: isBlank(nextEmail),
                }));
              }}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Customer type</label>
            <select
              className="h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-sm"
              value={form.customerType ?? "INDIVIDUAL"}
              onChange={(e) => {
                const nextType = e.target.value;
                setField("customerType", nextType);
                setEditableCustomer((prev) => ({
                  ...prev,
                  customerNationalId: nextType !== "COMPANY" && isBlank(form.customerNationalId),
                  customerCompanyRegistrationNo: nextType === "COMPANY" && isBlank(form.customerCompanyRegistrationNo),
                }));
              }}
            >
              <option value="INDIVIDUAL">Individual</option>
              <option value="COMPANY">Company</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Full name</label>
            {editableCustomer.customerFullName ? (
              <Input value={form.customerFullName ?? ""} onChange={(e) => setField("customerFullName", e.target.value)} />
            ) : (
              <SnapshotValue value={form.customerFullName} />
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Email</label>
            {editableCustomer.customerEmail ? (
              <Input value={form.customerEmail ?? ""} onChange={(e) => setField("customerEmail", e.target.value)} />
            ) : (
              <SnapshotValue value={form.customerEmail} />
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Phone</label>
            {editableCustomer.customerPhone ? (
              <Input value={form.customerPhone ?? ""} onChange={(e) => setField("customerPhone", e.target.value)} />
            ) : (
              <SnapshotValue value={form.customerPhone} />
            )}
          </div>
          {form.customerType === "COMPANY" ? (
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Company registration no.</label>
              {editableCustomer.customerCompanyRegistrationNo ? (
                <Input
                  value={form.customerCompanyRegistrationNo ?? ""}
                  onChange={(e) => setField("customerCompanyRegistrationNo", e.target.value)}
                />
              ) : (
                <SnapshotValue value={form.customerCompanyRegistrationNo} />
              )}
            </div>
          ) : null}
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm text-muted-foreground">Address</label>
            {editableCustomer.customerAddress ? (
              <Textarea value={form.customerAddress ?? ""} onChange={(e) => setField("customerAddress", e.target.value)} rows={2} />
            ) : (
              <SnapshotValue value={form.customerAddress} multiline />
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-base font-semibold">Unit / property</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Entity type</label>
            <select
              className="h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-sm"
              value={form.entityType ?? "UNIT"}
              onChange={(e) => {
                const nextType = e.target.value;
                setField("entityType", nextType);
                setField("entityId", null);
                setForm((prev) => ({
                  ...prev,
                  entityType: nextType,
                  entityId: null,
                  floorName: "",
                  unitName: "",
                  unitType: "",
                  unitSizeSqm: null,
                  ...(nextType === "PROJECT"
                    ? { buildingName: "" }
                    : nextType === "BUILDING"
                      ? {}
                      : nextType === "FLOOR"
                        ? {}
                        : {}),
                }));
              }}
            >
              <option value="PROJECT">Project</option>
              <option value="BUILDING">Building</option>
              <option value="FLOOR">Floor</option>
              <option value="UNIT">Unit</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Entity</label>
            <ContractEntityCombobox
              entityKind={entityKind}
              value={typeof form.entityId === "number" ? form.entityId : null}
              onChange={(id, row) => {
                setField("entityId", id);
                void hydrateEntitySnapshot(entityKind, id, row);
              }}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Project</label>
            <SnapshotValue value={form.projectName} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Building</label>
            <SnapshotValue value={form.buildingName} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Floor</label>
            <SnapshotValue value={form.floorName} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Unit</label>
            <SnapshotValue value={form.unitName} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Unit type</label>
            <SnapshotValue value={form.unitType} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Unit size (sqm)</label>
            <SnapshotValue value={form.unitSizeSqm} />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-base font-semibold">Deposit and hold terms</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Monthly rent amount (THB)</label>
            <Input type="number" value={form.monthlyRentAmount ?? ""} onChange={(e) => setField("monthlyRentAmount", e.target.value ? Number(e.target.value) : null)} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Calculation basis</label>
            <select
              className="h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-sm"
              value={form.depositCalculationBasis ?? "FIXED"}
              onChange={(e) => {
                const nextBasis = e.target.value as HoldingDepositCalculationBasis;
                setForm((prev) => ({
                  ...prev,
                  depositCalculationBasis: nextBasis,
                  depositAmount: nextBasis === "FIXED" ? prev.depositAmount : null,
                  depositPercentageRate: nextBasis === "PERCENTAGE" ? prev.depositPercentageRate : null,
                  depositDailyRateDays: nextBasis === "DAILY_RATE" ? prev.depositDailyRateDays : null,
                }));
              }}
            >
              <option value="DAILY_RATE">Daily rate</option>
              <option value="PERCENTAGE">Percentage</option>
              <option value="FIXED">Fixed amount</option>
            </select>
          </div>
          {form.depositCalculationBasis === "FIXED" ? (
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Fixed deposit amount (THB)</label>
              <Input type="number" value={form.depositAmount ?? ""} onChange={(e) => setField("depositAmount", e.target.value ? Number(e.target.value) : null)} />
            </div>
          ) : null}
          {form.depositCalculationBasis === "PERCENTAGE" ? (
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Deposit percentage (%)</label>
              <Input type="number" value={form.depositPercentageRate ?? ""} onChange={(e) => setField("depositPercentageRate", e.target.value ? Number(e.target.value) : null)} />
            </div>
          ) : null}
          {form.depositCalculationBasis === "DAILY_RATE" ? (
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Daily rate days</label>
              <Input type="number" value={form.depositDailyRateDays ?? ""} onChange={(e) => setField("depositDailyRateDays", e.target.value ? Number(e.target.value) : null)} />
            </div>
          ) : null}
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Calculated deposit amount (THB)</label>
            <SnapshotValue value={calculatedDepositAmount} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Hold start date</label>
            <Input type="date" value={form.holdStartDate ?? ""} onChange={(e) => setField("holdStartDate", e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Hold end date</label>
            <Input type="date" value={form.holdEndDate ?? ""} onChange={(e) => setField("holdEndDate", e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Payment method</label>
            <select
              className="h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-sm"
              value={form.paymentMethod ?? "BANK_TRANSFER"}
              onChange={(e) => setField("paymentMethod", e.target.value as HoldingDepositPaymentMethod)}
            >
              <option value="CASH">Cash</option>
              <option value="BANK_TRANSFER">Bank transfer</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          {form.paymentMethod === "OTHER" ? (
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Payment method (other)</label>
              <Input value={form.paymentMethodOther ?? ""} onChange={(e) => setField("paymentMethodOther", e.target.value)} />
            </div>
          ) : null}
          {form.paymentMethod === "BANK_TRANSFER" ? (
            <>
              <div>
                <label className="mb-1 block text-sm text-muted-foreground">Bank name</label>
                <Input value={form.bankName ?? ""} onChange={(e) => setField("bankName", e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-sm text-muted-foreground">Bank account name</label>
                <Input value={form.bankAccountName ?? ""} onChange={(e) => setField("bankAccountName", e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-sm text-muted-foreground">Bank account no.</label>
                <Input value={form.bankAccountNo ?? ""} onChange={(e) => setField("bankAccountNo", e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-sm text-muted-foreground">Transfer date</label>
                <Input type="date" value={form.bankTransferDate ?? ""} onChange={(e) => setField("bankTransferDate", e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-sm text-muted-foreground">Transfer reference</label>
                <Input value={form.bankTransferReference ?? ""} onChange={(e) => setField("bankTransferReference", e.target.value)} />
              </div>
            </>
          ) : null}
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Upon signing, the holding deposit shall be:</label>
            <select
              className="h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-sm"
              value={form.applyOnSign ?? "FIRST_MONTH_RENT"}
              onChange={(e) => {
                const next = e.target.value as HoldingDepositApplyOnSign;
                setField("applyOnSign", next);
                if (next !== "OTHER") {
                  setField("applyOnSignOther", "");
                }
              }}
            >
              <option value="FIRST_MONTH_RENT">First month rent</option>
              <option value="SECURITY_DEPOSIT">Security deposit</option>
              <option value="FULL_REFUND">Full refund on signing</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          {form.applyOnSign === "OTHER" ? (
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">If other, please specify</label>
              <Input
                value={form.applyOnSignOther ?? ""}
                onChange={(e) => setField("applyOnSignOther", e.target.value)}
                placeholder="Please specify"
              />
            </div>
          ) : null}
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-base font-semibold">Legal defaults</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Reminder days</label>
            <Input type="number" value={form.reminderDays ?? 3} onChange={(e) => setField("reminderDays", Number(e.target.value || 0))} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Refund business days</label>
            <Input type="number" value={form.refundBusinessDays ?? 5} onChange={(e) => setField("refundBusinessDays", Number(e.target.value || 0))} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Dispute negotiation days</label>
            <Input type="number" value={form.disputeResolutionDays ?? 30} onChange={(e) => setField("disputeResolutionDays", Number(e.target.value || 0))} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">Max extensions</label>
            <Input type="number" value={form.maxExtensions ?? 2} onChange={(e) => setField("maxExtensions", Number(e.target.value || 0))} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {mayEditForm ? (
          <Button type="button" variant="outline" disabled={isBusy} onClick={() => void onSaveDraft()}>
            {savingMode === "draft" ? "Saving draft…" : "Save draft"}
          </Button>
        ) : null}
        {mayEditForm && canSubmitAgreement ? (
          <Button type="button" disabled={isBusy} onClick={() => void onSubmit()}>
            {savingMode === "submit" ? "Submitting…" : "Submit agreement"}
          </Button>
        ) : null}
        {isEdit && agreementId && canRead && !embedded ? (
          <Button type="button" variant="outline" asChild>
            <Link to={holdingDepositDetailPath(agreementId)}>View detail</Link>
          </Button>
        ) : null}
        {isEdit && agreementId && form.status === "ACTIVE" && canRead ? (
          <>
            <Button type="button" variant="outline" onClick={() => void onPreviewPdf()}>
              Preview PDF
            </Button>
            <Button type="button" variant="outline" onClick={() => void onDownloadPdf()}>
              Download PDF
            </Button>
          </>
        ) : null}
        {embedded ? (
          <Button type="button" variant="outline" onClick={() => onCancel?.()}>
            Cancel
          </Button>
        ) : (
          <Button type="button" variant="outline" asChild>
            <Link to={holdingDepositListPath()}>Back to list</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
