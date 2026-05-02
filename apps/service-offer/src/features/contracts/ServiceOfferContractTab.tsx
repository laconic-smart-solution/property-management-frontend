import {
  createContractApis,
  useDuplicateServiceContractMutation,
  useServiceContractsPageableQuery,
  type ContractApis,
  type ServiceContractDto,
  type ServiceContractPageRequest,
} from "@repo/contract";
import {
  Button,
  ConfirmAlertModal,
  Popover,
  PopoverContent,
  PopoverTrigger,
  showToast,
} from "@repo/ui";
import { Copy, Eye, FileText, Loader2, MoreHorizontal, Pencil, Plus, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { taxInvoiceNewSearchParams } from "@service-offer/features/contracts/tax-invoice-contract-link";
import { SvoPaginationBar } from "@service-offer/features/service-offer/components/SvoPaginationBar";

export function ServiceOfferContractTab({ serviceOfferId }: { serviceOfferId: number }) {
  const apis = useMemo(() => createContractApis(), []);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const pageRequest = useMemo<ServiceContractPageRequest>(
    () => ({
      pageNumber,
      pageSize,
      sortBy: "updatedAt",
      sortOrder: "DESC",
      filter: {
        serviceId: serviceOfferId,
      },
    }),
    [pageNumber, pageSize, serviceOfferId],
  );

  const contractsQ = useServiceContractsPageableQuery(apis, pageRequest);

  const meta = contractsQ.data?.meta;
  const items = contractsQ.data?.items ?? [];
  const totalElements = meta?.totalElements ?? 0;
  const totalPages =
    meta?.totalPages ??
    Math.max(1, Math.ceil(totalElements / Math.max(pageSize, 1)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">Contracts for this service</h3>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" className="gap-1.5" asChild>
            <Link to={`/service-offer/${serviceOfferId}/contracts/new`}>
              <Plus className="size-3.5" aria-hidden />
              New contract
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={contractsQ.isFetching}
            onClick={() => void contractsQ.refetch()}
          >
            <RefreshCw
              className={`size-3.5 ${contractsQ.isFetching ? "animate-spin" : ""}`}
              aria-hidden
            />
            Refresh
          </Button>
        </div>
      </div>

      {contractsQ.isLoading ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading contracts…
        </p>
      ) : contractsQ.isError ? (
        <p className="text-sm text-destructive">
          Could not load contracts.{" "}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => void contractsQ.refetch()}
          >
            Try again
          </button>
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-6 text-sm text-muted-foreground">
          No service contracts linked to this offer yet.{" "}
          <Link
            to={`/service-offer/${serviceOfferId}/contracts/new`}
            className="font-medium text-primary underline"
          >
            Create one
          </Link>
          .
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-background shadow-sm">
          <ContractRows apis={apis} items={items} serviceOfferId={serviceOfferId} />
          <SvoPaginationBar
            pageNumber={pageNumber}
            pageSize={pageSize}
            totalPages={totalPages}
            totalCount={totalElements}
            onPageChange={(p) => setPageNumber(p)}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPageNumber(1);
            }}
            isLoading={contractsQ.isFetching}
          />
        </div>
      )}
    </div>
  );
}

function ContractRowActionsPopover({
  apis,
  c,
  serviceOfferId,
}: {
  apis: ContractApis;
  c: ServiceContractDto;
  serviceOfferId: number;
}) {
  const [open, setOpen] = useState(false);
  const [duplicateConfirmOpen, setDuplicateConfirmOpen] = useState(false);
  const navigate = useNavigate();
  const duplicateMut = useDuplicateServiceContractMutation(apis);
  const detailTo = `/service-offer/${serviceOfferId}/contracts/${c.id}`;
  const editTo = `/service-offer/${serviceOfferId}/contracts/${c.id}/edit`;
  const taxInvoiceTo = `/billing/tax-invoice/new?${taxInvoiceNewSearchParams(c, serviceOfferId)}`;

  return (
    <>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
          aria-label={`Actions for contract #${c.id}`}
        >
          <MoreHorizontal className="size-4" aria-hidden />
          <span className="sr-only">Open actions</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-52 p-1" align="end">
        <div className="flex flex-col gap-0.5">
          <Button variant="ghost" size="sm" className="h-9 justify-start gap-2 px-2 font-normal" asChild>
            <Link to={detailTo} onClick={() => setOpen(false)}>
              <Eye className="size-3.5 shrink-0 opacity-70" aria-hidden />
              View detail
            </Link>
          </Button>
          <Button variant="ghost" size="sm" className="h-9 justify-start gap-2 px-2 font-normal" asChild>
            <Link to={editTo} onClick={() => setOpen(false)}>
              <Pencil className="size-3.5 shrink-0 opacity-70" aria-hidden />
              Edit
            </Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 justify-start gap-2 px-2 font-normal"
            disabled={duplicateMut.isPending}
            onClick={() => {
              setOpen(false);
              setDuplicateConfirmOpen(true);
            }}
          >
            <Copy className="size-3.5 shrink-0 opacity-70" aria-hidden />
            Duplicate
          </Button>
          <Button variant="ghost" size="sm" className="h-9 justify-start gap-2 px-2 font-normal" asChild>
            <Link to={taxInvoiceTo} onClick={() => setOpen(false)}>
              <FileText className="size-3.5 shrink-0 opacity-70" aria-hidden />
              Tax invoice
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
    <ConfirmAlertModal
      open={duplicateConfirmOpen}
      onOpenChange={setDuplicateConfirmOpen}
      title="Duplicate this contract?"
      description="A new contract will be created with the same terms and form answers. You will be taken to the new contract."
      confirmLabel="Duplicate"
      pending={duplicateMut.isPending}
      onConfirm={async () => {
        try {
          const created = await duplicateMut.mutateAsync({ id: c.id });
          showToast.success({
            title: "Contract duplicated",
            description: `Opened contract #${created.id}.`,
          });
          navigate(`/service-offer/${serviceOfferId}/contracts/${created.id}`);
        } catch (e: unknown) {
          showToast.error({
            title: "Could not duplicate contract",
            description: e instanceof Error ? e.message : "Unknown error.",
          });
          throw e;
        }
      }}
    />
    </>
  );
}

function ContractRows({
  apis,
  items,
  serviceOfferId,
}: {
  apis: ContractApis;
  items: ServiceContractDto[];
  serviceOfferId: number;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="px-4 py-3 font-semibold">#</th>
            <th className="px-4 py-3 font-semibold">Customer</th>
            <th className="px-4 py-3 font-semibold">Period</th>
            <th className="px-4 py-3 font-semibold">Payment due date</th>
            <th className="px-4 py-3 font-semibold">Billing</th>
            <th className="px-4 py-3 font-semibold">Renew</th>
            <th className="px-4 py-3 font-semibold">Notice (days)</th>
            <th className="px-4 py-3 font-semibold">Additional form</th>
            <th className="px-4 py-3 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((c) => (
            <tr key={c.id} className="border-b">
              <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">
                #{c.id}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                Customer user {c.customerUserId}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-foreground">
                {c.contractStartDate} → {c.contractEndDate}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-foreground">
                {c.invoiceDueDate || "—"}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-foreground">{c.billingCycle}</td>
              <td className="whitespace-nowrap px-4 py-3 text-foreground">
                {c.renew ? "Yes" : "No"}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-foreground">
                {c.cancellationNoticePeriod}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                {c.additionalFormId != null ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <FileText className="size-3.5 text-muted-foreground" aria-hidden />
                    Form #{c.additionalFormId}
                  </span>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <div className="flex justify-end">
                  <ContractRowActionsPopover apis={apis} c={c} serviceOfferId={serviceOfferId} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
