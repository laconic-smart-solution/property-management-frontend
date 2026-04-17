import {
  type LeaseFormData,
  downloadLeasePdf,
  LeaseAgreementPreviewDialog,
  parseLeaseFormJsonForPdf,
} from "@repo/lease-pdf";
import { Button, showToast } from "@repo/ui";
import { Download, Eye, Pencil, Users } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LeaseContractStatusAdminSelect } from "@tenant-management/components/LeaseContractStatusAdminSelect";
import { PageHeader } from "@tenant-management/components/PageHeader";
import { StatCard } from "@tenant-management/components/StatCard";
import { StatusBadge } from "@tenant-management/components/StatusBadge";
import { CustomerDrawer } from "@tenant-management/features/customer/components/CustomerDrawer";
import { parseRouteId } from "@tenant-management/lib/parse-route-id";
import { useTnntLeaseContractsPage } from "@tenant-management/shared/queries/tnnt-lease-contract.query";
import { useTnntCustomer } from "@tenant-management/shared/queries/tnnt-customer.query";
import type { TnntLeaseContractDto } from "@tenant-management/shared/types/tnnt-api.types";

export function CustomerDetailPage() {
  const { customerId: customerIdParam = "" } = useParams();
  const customerId = parseRouteId(customerIdParam);

  const customerQuery = useTnntCustomer(customerId);
  const contractsQuery = useTnntLeaseContractsPage(
    {
      pageNumber: 1,
      pageSize: 20,
      sortBy: "createdAt",
      sortOrder: "DESC",
      filter: customerId != null ? { customerId } : undefined,
    },
    { enabled: customerId != null },
  );

  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [pdfBusyContractId, setPdfBusyContractId] = useState<number | null>(null);
  const [previewLeaseData, setPreviewLeaseData] = useState<LeaseFormData | null>(null);

  if (customerId === undefined) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-8 text-center text-stone-600">
        Invalid customer id.{" "}
        <Link to="/tenants" className="font-medium text-primary hover:underline">
          Back to tenants
        </Link>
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

  if (customerQuery.isError || !customerQuery.data || customerQuery.data.id == null) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-8 text-center text-stone-600">
        Tenant not found.{" "}
        <Link to="/tenants" className="font-medium text-primary hover:underline">
          Back to tenants
        </Link>
      </div>
    );
  }

  const customer = customerQuery.data;
  const cid = customer.id!;

  function leasePdfBasename(contract: TnntLeaseContractDto): string {
    const id = contract.id;
    const num = contract.contractNumber?.trim();
    if (num) return num.replace(/[^\w.-]+/g, "_");
    return id != null ? `lease-contract-${id}` : "lease-agreement";
  }

  function handlePreviewLeasePdf(contract: TnntLeaseContractDto) {
    const id = contract.id;
    if (id == null) return;
    const data = parseLeaseFormJsonForPdf(contract.formDataJson);
    if (!data) {
      showToast.error({
        title: "No agreement form data",
        description: "Save the lease with form details before generating a PDF.",
      });
      return;
    }
    setPreviewLeaseData(data);
  }

  async function handleDownloadLeasePdf(contract: TnntLeaseContractDto) {
    const id = contract.id;
    if (id == null) return;
    const data = parseLeaseFormJsonForPdf(contract.formDataJson);
    if (!data) {
      showToast.error({
        title: "No agreement form data",
        description: "Save the lease with form details before generating a PDF.",
      });
      return;
    }
    setPdfBusyContractId(id);
    try {
      await downloadLeasePdf(data, `${leasePdfBasename(contract)}.pdf`);
    } catch {
      showToast.error({ title: "Could not download lease agreement PDF" });
    } finally {
      setPdfBusyContractId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tenants", to: "/tenants" },
          { label: customer.companyName ?? `Tenant #${cid}` },
        ]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {customer.companyName ?? `Tenant #${cid}`}
            <StatusBadge>{customer.status}</StatusBadge>
          </span>
        }
        actions={
          <div className="flex items-center gap-2">
            <Button asChild variant="outline">
              <Link to={`/tenants/contracts/new?customerId=${cid}`}>
                New Lease
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditDrawerOpen(true)}
            >
              <Pencil className="size-4" />
              Edit Tenant
            </Button>
          </div>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Customer Type"
          value={customer.customerType ?? "—"}
          icon={Users}
        />
        <StatCard
          label="Preferred Language"
          value={customer.preferredLanguage ?? "—"}
        />
      </div>

      {/* Profile card */}
      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-stone-900">Profile details</h3>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["Company / Name", customer.companyName],
              ["Customer Type", customer.customerType],
              ["Phone", customer.phone],
              ["Nationality", customer.nationality],
              ["Tax ID", customer.taxId],
              ["Preferred Language", customer.preferredLanguage],
              ["Status", customer.status],
              ["Address", customer.address],
            ] as [string, string | undefined][]
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs uppercase tracking-wide text-stone-500">{label}</dt>
              <dd className="mt-0.5 text-sm font-medium text-stone-900">
                {value ?? "—"}
              </dd>
            </div>
          ))}
          <div>
            <dt className="text-xs uppercase tracking-wide text-stone-500">Created</dt>
            <dd className="mt-0.5 text-sm font-medium text-stone-900">
              {customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : "—"}
            </dd>
          </div>
        </dl>
      </div>

      <div className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-900">Lease contracts</h3>
          <Button asChild variant="outline" size="sm">
            <Link to={`/tenants/contracts/new?customerId=${cid}`}>New Lease</Link>
          </Button>
        </div>
        {contractsQuery.isPending ? (
          <p className="text-sm text-stone-500">Loading leases...</p>
        ) : contractsQuery.isError ? (
          <p className="text-sm text-red-600">Could not load lease contracts.</p>
        ) : (contractsQuery.data?.data ?? []).length === 0 ? (
          <p className="text-sm text-stone-500">No lease contracts yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-stone-200 text-left text-xs uppercase tracking-wide text-stone-500">
                  <th className="py-2 pr-3">Contract</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Period</th>
                  <th className="py-2 pr-3 text-right">Rent</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(contractsQuery.data?.data ?? []).map((c) => (
                  <tr key={c.id} className="border-b border-stone-100 text-sm">
                    <td className="py-2 pr-3 font-mono text-stone-800">
                      {c.id != null ? (
                        <Link
                          to={`/tenants/contracts/${c.id}/edit`}
                          className="text-primary underline underline-offset-2 transition-colors hover:text-primary/80"
                          title="Edit lease contract"
                        >
                          {c.contractNumber ?? `#${c.id}`}
                        </Link>
                      ) : (
                        c.contractNumber ?? "-"
                      )}
                    </td>
                    <td className="py-2 pr-3 text-stone-700">
                      {c.agreementType ?? "-"}
                    </td>
                    <td className="py-2 pr-3">
                      {c.id != null ? (
                        <LeaseContractStatusAdminSelect
                          contractId={c.id}
                          currentStatus={c.status}
                          triggerClassName="h-8 w-[min(100%,11rem)] min-w-[9rem] text-xs"
                        />
                      ) : (
                        <StatusBadge>{c.status}</StatusBadge>
                      )}
                    </td>
                    <td className="py-2 pr-3 text-stone-700">
                      {(c.leaseStartDate ?? "-") + " to " + (c.leaseEndDate ?? "-")}
                    </td>
                    <td className="py-2 pr-3 text-right text-stone-800">
                      {c.monthlyRent != null
                        ? `${c.currencyCode ?? "THB"} ${Number(c.monthlyRent).toLocaleString()}`
                        : "-"}
                    </td>
                    <td className="py-2 text-right">
                      {c.id != null ? (
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-1"
                            disabled={pdfBusyContractId === c.id}
                            onClick={() => handlePreviewLeasePdf(c)}
                          >
                            <Eye className="size-4" />
                            Preview
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-1"
                            disabled={pdfBusyContractId === c.id}
                            onClick={() => void handleDownloadLeasePdf(c)}
                          >
                            <Download className="size-4" />
                            PDF
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-stone-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CustomerDrawer
        open={editDrawerOpen}
        onOpenChange={setEditDrawerOpen}
        customer={customer}
      />

      <LeaseAgreementPreviewDialog
        open={previewLeaseData != null}
        onOpenChange={(open) => {
          if (!open) setPreviewLeaseData(null);
        }}
        data={previewLeaseData}
      />
    </div>
  );
}
