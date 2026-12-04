import { useState } from "react";
import { FileDown, FileText } from "lucide-react";
import { Button, Skeleton, showToast } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { useCustomerHoldingDepositsPage } from "@customer-app/shared/queries/customer-holding-deposit.query";
import { useCustomerLeaseContractsPage } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useCustomerRentalContractsPage } from "@customer-app/shared/queries/customer-rental-contract.query";
import { customerHoldingDepositService } from "@customer-app/shared/services/customer-holding-deposit.service";
import { customerLeaseContractService } from "@customer-app/shared/services/customer-lease-contract.service";
import { customerRentalContractService } from "@customer-app/shared/services/customer-rental-contract.service";
import { useLeaseListEnrichment } from "@customer-app/features/leases/hooks/use-lease-list-enrichment";
import {
  contractLinkedUnitId,
  leaseFormDataForContract,
  leaseListTitle,
} from "@customer-app/features/leases/lib/lease-contract-view";
import {
  rentalContractLinkedUnitId,
  rentalContractListTitle,
} from "@customer-app/features/leases/lib/rental-contract-view";
import { holdingDepositUnitTitle } from "@customer-app/features/holding-deposits/lib/holding-deposit-view";

type DocRow = {
  key: string;
  title: string;
  kind: string;
  filename: string;
  load: () => Promise<Blob>;
};

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Downloadable agreement PDFs gathered from the customer's real contracts and holds. */
export function AccountDocumentsTab() {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const rentalQ = useCustomerRentalContractsPage(1, 50);
  const leaseQ = useCustomerLeaseContractsPage(1, 50);
  const holdsQ = useCustomerHoldingDepositsPage({
    pageNumber: 1,
    pageSize: 50,
    filter: { status: "ACTIVE" },
  });

  const rentals = rentalQ.data?.data ?? [];
  const leases = leaseQ.data?.data ?? [];
  const holds = holdsQ.data?.data ?? [];
  const { unitById, serviceNameById } = useLeaseListEnrichment(rentals, leases);

  const rows: DocRow[] = [];
  for (const c of rentals) {
    if (c.id == null || c.additionalFormId == null) continue;
    const unitId = rentalContractLinkedUnitId(c);
    const unit = unitId != null ? unitById[unitId] : undefined;
    rows.push({
      key: `rental-${c.id}`,
      title: rentalContractListTitle(c, { unit }),
      kind: "Rental contract",
      filename: `rental-contract-${c.id}.pdf`,
      load: () => customerRentalContractService.getAdditionalFormPdfBlob(c.id),
    });
  }
  for (const c of leases) {
    if (c.id == null || c.additionalFormId == null) continue;
    const form = leaseFormDataForContract(c);
    const unitId = contractLinkedUnitId(c, form);
    const unit = unitId != null ? unitById[unitId] : undefined;
    rows.push({
      key: `lease-${c.id}`,
      title: leaseListTitle(c, { serviceNameById, unit }),
      kind: "Service agreement",
      filename: `contract-${c.id}-additional-form.pdf`,
      load: () => customerLeaseContractService.getAdditionalFormPdfBlob(c.id as number),
    });
  }
  for (const h of holds) {
    rows.push({
      key: `hold-${h.id}`,
      title: `${h.documentRef?.trim() || `Agreement #${h.id}`} · ${holdingDepositUnitTitle(h)}`,
      kind: "Holding deposit agreement",
      filename: `${h.documentRef || `holding-deposit-${h.id}`}.pdf`,
      load: () => customerHoldingDepositService.getPdfBlob(h.id),
    });
  }

  const loading = rentalQ.isLoading || leaseQ.isLoading || holdsQ.isLoading;

  const download = async (row: DocRow) => {
    setBusyKey(row.key);
    try {
      saveBlob(await row.load(), row.filename);
    } catch (e) {
      showToast.error({
        title: "Could not download PDF",
        description: extractApiErrorMessage(e),
      });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
      <h2 className="text-base font-semibold text-foreground">Documents</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Agreements from your contracts and active holds. Invoices and receipts are under{" "}
        <span className="font-medium text-foreground">Invoices</span>.
      </p>

      <div className="mt-6">
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center">
            <FileText className="mx-auto size-8 text-muted-foreground/60" aria-hidden />
            <p className="mt-3 text-sm font-medium text-foreground">No documents yet</p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
              Agreement PDFs appear here once your property team issues a contract or hold.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {rows.map((row) => (
              <li
                key={row.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-border p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{row.title}</p>
                    <p className="text-xs text-muted-foreground">{row.kind} · PDF</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0 gap-1.5"
                  disabled={busyKey === row.key}
                  onClick={() => void download(row)}
                >
                  <FileDown className="size-4" aria-hidden />
                  {busyKey === row.key ? "Downloading…" : "Download"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
