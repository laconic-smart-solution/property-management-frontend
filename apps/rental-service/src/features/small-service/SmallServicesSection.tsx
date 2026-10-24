import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Textarea,
  showToast,
  cn,
} from "@repo/ui";
import {
  FileText,
  Plus,
  Loader2,
  Trash2,
  Receipt,
  ExternalLink,
  Sparkles,
  Layers,
} from "lucide-react";
import {
  fetchSmallServices,
  createSmallService,
  createSmallServiceInvoice,
  deleteSmallService,
  type SmallServiceDto,
} from "../../shared/api/small-service-api";

interface SmallServicesSectionProps {
  entityType: "BOOKING" | "RENTAL";
  entityId: number;
  className?: string;
  onInvoiceCreated?: () => void;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function SmallServicesSection({
  entityType,
  entityId,
  className,
  onInvoiceCreated,
}: SmallServicesSectionProps) {
  const navigate = useNavigate();
  const [services, setServices] = useState<SmallServiceDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fee, setFee] = useState("");
  const [createInvoiceImmediately, setCreateInvoiceImmediately] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [invoicingId, setInvoicingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadServices = useCallback(async () => {
    if (!entityId || entityId <= 0) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSmallServices(entityType, entityId);
      setServices(data);
    } catch (err: any) {
      console.error("Failed to load services:", err);
      setError(err?.message || "Failed to load services");
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  const handleOpenDialog = () => {
    setTitle("");
    setDescription("");
    setFee("");
    setCreateInvoiceImmediately(true);
    setDialogOpen(true);
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const feeNum = parseFloat(fee);

    if (!cleanTitle) {
      showToast.error({ title: "Title required", description: "Please enter a service title." });
      return;
    }
    if (isNaN(feeNum) || feeNum <= 0) {
      showToast.error({ title: "Valid fee required", description: "Please enter a positive amount in THB." });
      return;
    }

    setSubmitting(true);
    try {
      const created = await createSmallService({
        entityType,
        entityId,
        title: cleanTitle,
        description: description.trim() || undefined,
        fee: feeNum,
        createInvoiceImmediately,
      });

      showToast.success({
        title: "Service request created",
        description: createInvoiceImmediately && created.taxInvoiceId
          ? "Service request created and invoice issued."
          : "Service request added successfully.",
      });

      setDialogOpen(false);
      await loadServices();

      if (createInvoiceImmediately && created.taxInvoiceId) {
        onInvoiceCreated?.();
        navigate(`/billing/tax-invoice/${created.taxInvoiceId}`);
      }
    } catch (err: any) {
      console.error("Failed to create service:", err);
      showToast.error({
        title: "Creation failed",
        description: err?.response?.data?.message || err?.message || "Could not save service request.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateInvoice = async (service: SmallServiceDto) => {
    setInvoicingId(service.id);
    try {
      const res = await createSmallServiceInvoice(service.id);
      showToast.success({
        title: "Invoice created",
        description: "Tax invoice has been issued for this service.",
      });
      await loadServices();
      onInvoiceCreated?.();
      if (res?.id) {
        navigate(`/billing/tax-invoice/${res.id}`);
      }
    } catch (err: any) {
      console.error("Failed to create invoice:", err);
      showToast.error({
        title: "Invoice creation failed",
        description: err?.response?.data?.message || err?.message || "Could not create invoice.",
      });
    } finally {
      setInvoicingId(null);
    }
  };

  const handleDeleteService = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this service request?")) return;
    setDeletingId(id);
    try {
      await deleteSmallService(id);
      showToast.success({ title: "Service request deleted" });
      await loadServices();
    } catch (err: any) {
      console.error("Failed to delete service:", err);
      showToast.error({
        title: "Delete failed",
        description: err?.response?.data?.message || err?.message || "Could not delete service request.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const totalFees = services.reduce((acc, s) => acc + (Number(s.fee) || 0), 0);

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <Sparkles className="size-4 text-amber-500" />
            Service Requests & Add-ons
          </h3>
          <p className="text-xs text-muted-foreground">
            Ad-hoc tenant services (e.g. key replacement, deep cleaning, parking permits, repairs) with automated invoice generation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {services.length > 0 && (
            <div className="hidden rounded-lg bg-muted/60 px-3 py-1.5 text-xs font-medium text-foreground sm:block">
              Total Services: <span className="font-bold text-amber-600 dark:text-amber-400">{formatCurrency(totalFees)}</span>
            </div>
          )}
          <Button
            type="button"
            size="sm"
            onClick={handleOpenDialog}
            className="gap-1.5 shadow-sm"
          >
            <Plus className="size-4" />
            Add Service Request
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-8 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin text-primary" />
          Loading services...
        </div>
      ) : error ? (
        <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : services.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 p-8 text-center">
          <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-muted">
            <Layers className="size-5 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground">No service requests yet</p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Record ad-hoc service requests for this rental contract such as cleaning, moving assistance, or key cards.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleOpenDialog}
            className="mt-4 gap-1.5"
          >
            <Plus className="size-3.5" />
            Add First Service
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border text-sm">
              <thead className="bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left">Service Title</th>
                  <th className="px-4 py-3 text-left">Description</th>
                  <th className="px-4 py-3 text-right">Fee (THB)</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-left">Invoice</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {services.map((row) => {
                  const isInvoiced = row.status === "INVOICED" || Boolean(row.taxInvoiceId);
                  return (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-muted/40"
                    >
                      <td className="px-4 py-3.5 font-medium text-foreground">
                        {row.title}
                      </td>
                      <td className="max-w-xs truncate px-4 py-3.5 text-xs text-muted-foreground" title={row.description || undefined}>
                        {row.description || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-foreground">
                        {formatCurrency(row.fee)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        {isInvoiced ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                            Invoiced
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {row.taxInvoiceId ? (
                          <Link
                            to={`/billing/tax-invoice/${row.taxInvoiceId}`}
                            className="inline-flex items-center gap-1 font-mono text-xs font-medium text-primary hover:underline"
                          >
                            <FileText className="size-3" />
                            {row.taxInvoiceNumber || `#${row.taxInvoiceId}`}
                            <ExternalLink className="size-2.5 opacity-60" />
                          </Link>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(row.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {!isInvoiced ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1 border-primary/30 px-2.5 text-xs text-primary hover:bg-primary/10"
                                disabled={invoicingId === row.id}
                                onClick={() => handleCreateInvoice(row)}
                              >
                                {invoicingId === row.id ? (
                                  <Loader2 className="size-3 animate-spin" />
                                ) : (
                                  <Receipt className="size-3" />
                                )}
                                Create Invoice
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                                disabled={deletingId === row.id}
                                onClick={() => handleDeleteService(row.id)}
                                title="Delete service request"
                              >
                                {deletingId === row.id ? (
                                  <Loader2 className="size-3 animate-spin" />
                                ) : (
                                  <Trash2 className="size-3.5" />
                                )}
                              </Button>
                            </>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                              asChild
                            >
                              <Link to={`/billing/tax-invoice/${row.taxInvoiceId}`}>
                                View Invoice
                              </Link>
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Service Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="size-5 text-amber-500" />
              New Service Request
            </DialogTitle>
            <DialogDescription>
              Record an ad-hoc service or fee requested by the tenant for this rental contract.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateService} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="rental-service-title" className="text-xs font-semibold">
                Service Title <span className="text-destructive">*</span>
              </Label>
              <Input
                id="rental-service-title"
                placeholder="e.g. Deep cleaning, Key card replacement, Parking fee"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rental-service-fee" className="text-xs font-semibold">
                Fee (THB) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="rental-service-fee"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rental-service-desc" className="text-xs font-semibold">
                Description / Notes
              </Label>
              <Textarea
                id="rental-service-desc"
                rows={3}
                placeholder="Optional details, tenant notes, or service specifications..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-3">
              <input
                type="checkbox"
                id="rental-auto-invoice"
                checked={createInvoiceImmediately}
                onChange={(e) => setCreateInvoiceImmediately(e.target.checked)}
                className="size-4 rounded border-input text-primary focus:ring-primary"
              />
              <Label htmlFor="rental-auto-invoice" className="cursor-pointer text-xs font-medium text-foreground">
                Issue tax invoice immediately for this service
              </Label>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Service Request"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
