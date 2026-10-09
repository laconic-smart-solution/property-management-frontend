import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Skeleton } from "@repo/ui";
import {
  createContractApis,
  useServiceContractsPageableQuery,
  type ServiceContractDto,
} from "@repo/contract";
import {
  createRentalContractApis,
  useRentalContractsPageableQuery,
  type RentalContractDto,
} from "@repo/rental-contract";
import { StatusBadge } from "@tenant-management/components/StatusBadge";
import {
  lilyRentalContractAdminDetailPath,
  lilyServiceContractAdminDetailPath,
} from "@tenant-management/shared/lib/contract-admin-paths";

type ContractPhase = "active" | "upcoming" | "expired" | "unknown";

function parseDay(iso: string | undefined): number | null {
  if (!iso?.trim()) return null;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : null;
}

function contractPhase(
  start: string | undefined,
  end: string | undefined,
): ContractPhase {
  const s = parseDay(start);
  const e = parseDay(end);
  if (s == null || e == null) return "unknown";
  const now = Date.now();
  if (now < s) return "upcoming";
  if (now > e) return "expired";
  return "active";
}

function formatDateOnly(iso: string | undefined): string {
  if (!iso?.trim()) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString();
}

function phaseTone(
  phase: ContractPhase,
): "success" | "warning" | "neutral" | "danger" {
  switch (phase) {
    case "active":
      return "success";
    case "upcoming":
      return "warning";
    case "expired":
      return "neutral";
    default:
      return "danger";
  }
}

function summarizePhases(
  rows: Array<{ contractStartDate?: string; contractEndDate?: string }>,
) {
  const counts = { active: 0, upcoming: 0, expired: 0, unknown: 0 };
  for (const row of rows) {
    counts[contractPhase(row.contractStartDate, row.contractEndDate)] += 1;
  }
  return counts;
}

function ProgressStat({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="min-w-0 rounded-md border border-stone-200 bg-white px-2.5 py-1.5">
      <p className="text-[10px] font-medium uppercase tracking-wide text-stone-500">
        {label}
      </p>
      <p className="text-sm font-semibold tabular-nums text-stone-900">{value}</p>
    </div>
  );
}

function ContractMiniList({
  kind,
  rows,
  totalCount,
}: {
  kind: "service" | "rental";
  rows: Array<ServiceContractDto | RentalContractDto>;
  totalCount: number;
}) {
  const phases = summarizePhases(rows);
  const preview = rows.slice(0, 5);

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-stone-600">
          {kind === "service" ? "Service agreements" : "Rental contracts"}
        </h4>
        <p className="text-xs text-stone-500">
          {totalCount} total
          {totalCount > rows.length ? ` · showing ${rows.length}` : ""}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <ProgressStat label="Active" value={phases.active} />
        <ProgressStat label="Upcoming" value={phases.upcoming} />
        <ProgressStat label="Expired" value={phases.expired} />
        <ProgressStat label="Unknown" value={phases.unknown} />
      </div>

      {preview.length === 0 ? (
        <p className="text-sm text-stone-500">None yet for this user.</p>
      ) : (
        <ul className="divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white">
          {preview.map((row) => {
            const phase = contractPhase(row.contractStartDate, row.contractEndDate);
            const to =
              kind === "service"
                ? lilyServiceContractAdminDetailPath(row.id)
                : lilyRentalContractAdminDetailPath(row.id);
            return (
              <li
                key={`${kind}-${row.id}`}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs text-stone-600">#{row.id}</p>
                  <p className="text-xs text-stone-500">
                    {formatDateOnly(row.contractStartDate)} →{" "}
                    {formatDateOnly(row.contractEndDate)}
                    {row.entityType?.trim()
                      ? ` · ${row.entityType}${
                          row.entityId != null ? ` #${row.entityId}` : ""
                        }`
                      : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone={phaseTone(phase)}>
                    {phase.toUpperCase()}
                  </StatusBadge>
                  <Link
                    to={to}
                    className="text-xs font-medium text-primary hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Open
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Lazy contract progress for a user row — only mounts (and fetches) when the row is revealed.
 */
export function CustomerContractsProgressPanel({
  lilyUserId,
}: {
  lilyUserId: number | null;
}) {
  const serviceApis = useMemo(() => createContractApis(), []);
  const rentalApis = useMemo(() => createRentalContractApis(), []);

  const enabled = lilyUserId != null && lilyUserId > 0;

  const serviceRequest = useMemo(
    () => ({
      pageNumber: 1,
      pageSize: 20,
      sortBy: "updatedAt",
      sortOrder: "DESC" as const,
      filter: enabled ? { customerUserId: lilyUserId! } : {},
    }),
    [enabled, lilyUserId],
  );

  const rentalRequest = useMemo(
    () => ({
      pageNumber: 1,
      pageSize: 20,
      sortBy: "updatedAt",
      sortOrder: "DESC" as const,
      filter: enabled ? { customerUserId: lilyUserId! } : {},
    }),
    [enabled, lilyUserId],
  );

  const serviceQ = useServiceContractsPageableQuery(serviceApis, serviceRequest, {
    enabled,
  });
  const rentalQ = useRentalContractsPageableQuery(rentalApis, rentalRequest, {
    enabled,
  });

  if (!enabled) {
    return (
      <p className="text-sm text-stone-600">
        Link a Lily user id on this member to load service agreements and rental
        contracts.
      </p>
    );
  }

  const serviceLoading = serviceQ.isPending || (serviceQ.isFetching && !serviceQ.data);
  const rentalLoading = rentalQ.isPending || (rentalQ.isFetching && !rentalQ.data);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-stone-200 bg-white/80 p-3 sm:p-4">
        {serviceQ.isError ? (
          <p className="text-sm text-red-800">
            Could not load service agreements.
          </p>
        ) : serviceLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <ContractMiniList
            kind="service"
            rows={serviceQ.data?.items ?? []}
            totalCount={Number(
              serviceQ.data?.meta?.totalElements ??
                serviceQ.data?.items?.length ??
                0,
            )}
          />
        )}
      </div>

      <div className="rounded-xl border border-stone-200 bg-white/80 p-3 sm:p-4">
        {rentalQ.isError ? (
          <p className="text-sm text-red-800">Could not load rental contracts.</p>
        ) : rentalLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <ContractMiniList
            kind="rental"
            rows={rentalQ.data?.items ?? []}
            totalCount={Number(
              rentalQ.data?.meta?.totalElements ??
                rentalQ.data?.items?.length ??
                0,
            )}
          />
        )}
      </div>
    </div>
  );
}
