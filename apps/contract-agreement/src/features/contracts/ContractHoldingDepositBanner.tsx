import { Button } from "@repo/ui";
import { Banknote, CalendarDays, ExternalLink, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { holdingDepositDetailPath } from "@contract-agreement/lib/holding-deposit-paths";
import type { HoldingDepositAgreementDto } from "@contract-agreement/shared/types/holding-deposit.types";
import { cn } from "@contract-agreement/lib/cn";

function fmtThb(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount)) return "—";
  return `฿${amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function fmtDate(v?: string | null): string {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleDateString();
}

export type ContractHoldingDepositBannerProps = {
  agreement: HoldingDepositAgreementDto;
  /** Emphasize when navigating directly from an HDA detail page. */
  emphasized?: boolean;
  className?: string;
};

export function ContractHoldingDepositBanner({
  agreement,
  emphasized = false,
  className,
}: ContractHoldingDepositBannerProps) {
  const amount = agreement.depositAmount != null ? Number(agreement.depositAmount) : null;
  const docRef = agreement.documentRef?.trim() || `HDA #${agreement.id}`;

  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-xl border p-4 sm:p-5",
        emphasized
          ? "border-emerald-300/80 bg-gradient-to-br from-emerald-50 via-white to-amber-50/60 shadow-sm"
          : "border-border bg-muted/30",
        className,
      )}
      aria-labelledby="contract-hda-banner-title"
    >
      {emphasized ? (
        <div
          className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-emerald-200/30 blur-2xl"
          aria-hidden
        />
      ) : null}

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex size-9 items-center justify-center rounded-lg",
                emphasized ? "bg-emerald-600/10 text-emerald-700" : "bg-primary/10 text-primary",
              )}
            >
              <ShieldCheck className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p
                id="contract-hda-banner-title"
                className="text-sm font-semibold text-foreground"
              >
                Active holding deposit
              </p>
              <p className="text-xs text-muted-foreground">
                Linked to this unit — credit can apply on the first contract invoice.
              </p>
            </div>
            {agreement.status ? (
              <span className="inline-flex shrink-0 items-center rounded-md border border-border bg-background px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {agreement.status}
              </span>
            ) : null}
          </div>

          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border/70 bg-background/80 px-3 py-2.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <Banknote className="size-3.5" aria-hidden />
                Holding deposit amount
              </dt>
              <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-800">
                {fmtThb(amount)}
              </dd>
            </div>
            <div className="rounded-lg border border-border/70 bg-background/80 px-3 py-2.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <CalendarDays className="size-3.5" aria-hidden />
                Hold period
              </dt>
              <dd className="mt-1 text-sm font-medium text-foreground">
                {fmtDate(agreement.holdStartDate)} → {fmtDate(agreement.holdEndDate)}
              </dd>
            </div>
          </dl>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Agreement <span className="font-medium text-foreground">{docRef}</span>
            {agreement.customerFullName ? (
              <>
                {" "}
                · Customer <span className="font-medium text-foreground">{agreement.customerFullName}</span>
              </>
            ) : null}
            {agreement.unitName ? (
              <>
                {" "}
                · Unit <span className="font-medium text-foreground">{agreement.unitName}</span>
              </>
            ) : null}
          </p>
        </div>

        {agreement.id > 0 ? (
          <Button type="button" variant="outline" size="sm" className="shrink-0 gap-1.5 self-start" asChild>
            <Link to={holdingDepositDetailPath(agreement.id)}>
              View agreement
              <ExternalLink className="size-3.5" aria-hidden />
            </Link>
          </Button>
        ) : null}
      </div>
    </section>
  );
}

export function buildCreateContractSearchParamsFromHda(
  agreement: Pick<
    HoldingDepositAgreementDto,
    "id" | "customerUserId" | "entityType" | "entityId"
  >,
): string {
  const params = new URLSearchParams();
  if (agreement.customerUserId != null && agreement.customerUserId > 0) {
    params.set("customerUserId", String(agreement.customerUserId));
  }
  if (agreement.entityType === "UNIT" && agreement.entityId != null && agreement.entityId > 0) {
    params.set("entityType", "UNIT");
    params.set("entityId", String(agreement.entityId));
  }
  if (agreement.id > 0) {
    params.set("holdingDepositAgreementId", String(agreement.id));
  }
  return params.toString();
}
