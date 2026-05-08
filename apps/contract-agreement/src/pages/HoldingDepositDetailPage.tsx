import { Button, Input, showToast } from "@repo/ui";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@contract-agreement/components/PageHeader";
import { getHoldingDepositPdfBlob } from "@contract-agreement/shared/api/holding-deposit-api";
import {
  useAddHoldingDepositExtension,
  useHoldingDepositDetail,
} from "@contract-agreement/shared/queries/holding-deposit.query";
import type { HoldingDepositPaymentMethod } from "@contract-agreement/shared/types/holding-deposit.types";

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

export function HoldingDepositDetailPage() {
  const navigate = useNavigate();
  const { agreementId: agreementIdParam } = useParams<{ agreementId: string }>();
  const agreementId = parseId(agreementIdParam);
  const detailQ = useHoldingDepositDetail(agreementId);
  const addExtensionMut = useAddHoldingDepositExtension();

  const [newHoldEndDate, setNewHoldEndDate] = useState("");
  const [extensionFeeAmount, setExtensionFeeAmount] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<HoldingDepositPaymentMethod>("BANK_TRANSFER");
  const [ref, setRef] = useState("");

  const agreement = detailQ.data;
  const canExtend = useMemo(
    () => agreement != null && agreement.status !== "CANCELLED" && agreement.status !== "FORFEITED",
    [agreement],
  );
  const canExportPdf = agreement != null && agreement.status === "ACTIVE";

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

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <PageHeader
        breadcrumbs={[
          { label: "Contracts & agreements", to: "/contracts" },
          { label: "Holding deposit agreements", to: "/contracts/holding-deposits" },
          { label: agreement?.documentRef || "Detail" },
        ]}
        title={agreement?.documentRef || "Holding Deposit Agreement"}
        description="Legal snapshot and extension history."
        actions={
          <div className="flex flex-wrap gap-2">
            {agreementId ? (
              <Button type="button" variant="outline" onClick={() => navigate(`/contracts/holding-deposits/${agreementId}/edit`)}>
                Edit
              </Button>
            ) : null}
            {canExportPdf ? (
              <>
                <Button type="button" variant="outline" onClick={() => void onPreviewPdf()}>
                  Preview PDF
                </Button>
                <Button type="button" variant="outline" onClick={() => void onDownloadPdf()}>
                  Download PDF
                </Button>
              </>
            ) : null}
            <Button type="button" variant="outline" asChild>
              <Link to="/contracts/holding-deposits">Back to list</Link>
            </Button>
          </div>
        }
      />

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
          </section>

          <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold">Customer and unit details</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-stone-200 p-3 text-sm">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="font-medium">Customer</h3>
                  {agreement.customerUserId != null && agreement.customerUserId > 0 ? (
                    <Button type="button" variant="outline" size="sm" asChild>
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
                    <Button type="button" variant="outline" size="sm" asChild>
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
                  <Button type="button" disabled={addExtensionMut.isPending} onClick={() => void onAddExtension()}>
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
    </div>
  );
}
