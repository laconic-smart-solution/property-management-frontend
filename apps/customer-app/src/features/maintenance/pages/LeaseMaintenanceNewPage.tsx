import { useEffect, useMemo, useState, type FormEvent } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Wrench } from "lucide-react";
import { Button, Input, Label, Textarea, cn, showToast } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { isInactiveCustomerLeaseStatus } from "@customer-app/features/leases/lib/customer-lease-visibility";
import { parseLeaseContractRouteId } from "@customer-app/features/leases/lib/parse-lease-route-id";
import {
  leaseContractHasMaintenanceEntity,
  leaseFormDataForContract,
  leaseListTitle,
  leaseMaintenanceContextLabel,
} from "@customer-app/features/leases/lib/lease-contract-view";
import { spacesHubHref } from "@customer-app/features/spaces/lib/spaces-hub";
import { useCustomerLeaseContract } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { toCustomerUserView } from "@customer-app/shared/lib/customer-user";

const QUICK_TOPICS = [
  "Leak / plumbing",
  "Air conditioning",
  "Electrical",
  "Door or lock",
  "Cleaning",
  "Other",
] as const;

const NEXT_STEPS = [
  "Our team reviews your request and approves it.",
  "If there is a cost share, you’ll be asked to confirm the charge.",
  "The work is carried out and the request is marked resolved.",
  "Any invoice for your share appears under Invoices.",
] as const;

export function LeaseMaintenanceNewPage() {
  const { leaseId } = useParams();
  const navigate = useNavigate();
  const contractId = parseLeaseContractRouteId(leaseId);
  const leaseQuery = useCustomerLeaseContract(contractId);
  const contract = leaseQuery.data;
  const { createTicket } = useMaintenanceTickets();
  const session = useAuthSession();
  const user = toCustomerUserView(session);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [feeTypeId, setFeeTypeId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const maintenanceFees = useMemo(
    () =>
      contract?.maintenanceRequestFees?.filter(
        (row) => row.feeTypeId != null,
      ) ?? [],
    [contract?.maintenanceRequestFees],
  );

  useEffect(() => {
    if (maintenanceFees.length === 1) {
      const id = maintenanceFees[0]?.feeTypeId;
      if (id != null) setFeeTypeId(String(id));
    }
  }, [maintenanceFees]);

  if (leaseId != null && contractId == null) {
    return <Navigate to={appHref("leases")} replace />;
  }

  const loading = leaseQuery.isPending;
  const error = leaseQuery.isError
    ? extractApiErrorMessage(leaseQuery.error)
    : null;
  const idStr = contractId != null ? String(contractId) : "";

  if (!loading && !error && contract == null && contractId != null) {
    return <Navigate to={appHref("leases")} replace />;
  }

  if (
    !loading &&
    !error &&
    contract != null &&
    isInactiveCustomerLeaseStatus(contract.status)
  ) {
    return <Navigate to={appHref("leases")} replace />;
  }

  if (
    !loading &&
    !error &&
    contract != null &&
    !leaseContractHasMaintenanceEntity(contract)
  ) {
    return <Navigate to={appHref(`leases/${idStr}`)} replace />;
  }

  const form = contract ? leaseFormDataForContract(contract) : null;
  const leaseLabel = contract
    ? leaseMaintenanceContextLabel(contract, form)
    : "";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!contract?.id || submitting) return;
    const t = title.trim();
    const d = description.trim();
    if (!t || !d) return;
    if (maintenanceFees.length > 0 && !feeTypeId.trim()) return;
    setSubmitting(true);
    try {
      const created = await createTicket({
        leaseId: String(contract.id),
        leaseLabel,
        customerName: user.fullName || "Customer",
        title: t,
        description: d,
        entityType: String(contract.entityType).trim(),
        entityId: contract.entityId as number,
        ...(feeTypeId.trim()
          ? { feeTypeId: Number(feeTypeId) }
          : {}),
      });
      navigate(appHref(`leases/${idStr}/maintenance/${created.id}`));
    } catch (err) {
      showToast.error({
        title: "Could not submit request",
        description: extractApiErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 h-9 gap-1.5 px-2 text-muted-foreground hover:text-foreground"
      >
        <Link to={spacesHubHref("maintenance")}>
          <ArrowLeft className="size-4" />
          {contract ? `${leaseListTitle(contract)} · requests` : "Maintenance"}
        </Link>
      </Button>

      <header>
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Maintenance
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          New maintenance request
        </h1>
        {loading ? (
          <div className="mt-2 h-4 w-full max-w-md animate-pulse rounded bg-muted" />
        ) : error ? (
          <p className="mt-1 text-sm text-destructive">{error}</p>
        ) : (
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
            {leaseLabel}
          </p>
        )}
      </header>

      {loading ? (
        <div className="space-y-5 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="h-5 w-40 animate-pulse rounded bg-muted" />
          <div className="h-10 w-full animate-pulse rounded-md bg-muted" />
          <div className="h-32 w-full animate-pulse rounded-md bg-muted" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_18rem] lg:items-start">
          <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
              <Wrench className="size-4 shrink-0 text-primary" aria-hidden />
              Request details
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              A clear title and description help the team triage and respond faster.
            </p>

            <form onSubmit={(e) => void submit(e)} className="mt-6 space-y-6">
              {maintenanceFees.length > 0 ? (
                <fieldset className="space-y-3">
                  <legend className="text-sm font-medium text-foreground">
                    Fee category
                  </legend>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Your contract defines how costs are shared. After work is done, you
                    will be invoiced for your share; the exact amount depends on the
                    repair total.
                  </p>
                  <ul className="space-y-2">
                    {maintenanceFees.map((row) => {
                      const id = row.feeTypeId != null ? String(row.feeTypeId) : "";
                      const pct =
                        typeof row.customerFeePercentage === "number"
                          ? row.customerFeePercentage
                          : Number(row.customerFeePercentage ?? NaN);
                      const pctLabel = Number.isFinite(pct)
                        ? pct.toLocaleString(undefined, {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 2,
                          })
                        : "—";
                      const isOthers =
                        (row.feeTypeName?.trim() ?? "").toLowerCase() === "others";
                      return (
                        <li key={id}>
                          <label className="flex cursor-pointer gap-3 rounded-xl border border-border bg-muted/20 p-4 transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/[0.05]">
                            <input
                              type="radio"
                              name="mt-fee-type"
                              value={id}
                              checked={feeTypeId === id}
                              onChange={() => setFeeTypeId(id)}
                              className="mt-1 size-4 shrink-0 accent-primary"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-medium text-foreground">
                                {row.feeTypeName?.trim() || "Fee type"}
                              </span>
                              <span className="mt-0.5 block text-xs text-muted-foreground">
                                {isOthers
                                  ? "General maintenance not listed above. Your share: "
                                  : "Your share of maintenance costs (contract): "}
                                <span className="font-medium text-foreground">
                                  {pctLabel}%
                                </span>
                              </span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </fieldset>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="mt-title">Title</Label>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Quick topics">
                  {QUICK_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setTitle(topic)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        title === topic
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                      )}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
                <Input
                  id="mt-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Short summary (e.g. leak under kitchen sink)"
                  required
                  disabled={!contract}
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mt-body">Details</Label>
                <Textarea
                  id="mt-body"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is happening, where it is, and when you first noticed it"
                  rows={6}
                  required
                  disabled={!contract}
                  className="min-h-[148px] resize-y"
                />
              </div>
              <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
                <Button type="button" variant="outline" className="w-full sm:w-auto" asChild>
                  <Link to={spacesHubHref("maintenance")}>Cancel</Link>
                </Button>
                <Button
                  type="submit"
                  className="w-full shadow-sm sm:w-auto"
                  disabled={
                    !contract ||
                    submitting ||
                    (maintenanceFees.length > 0 && !feeTypeId.trim())
                  }
                >
                  {submitting ? "Submitting…" : "Submit request"}
                </Button>
              </div>
            </form>
          </section>

          <aside className="rounded-2xl border border-border bg-muted/30 p-6 lg:sticky lg:top-24">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              What happens next
            </h2>
            <ol className="mt-4 space-y-4">
              {NEXT_STEPS.map((step, i) => (
                <li key={step} className="flex gap-3 text-xs leading-relaxed text-muted-foreground">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      )}
    </div>
  );
}
