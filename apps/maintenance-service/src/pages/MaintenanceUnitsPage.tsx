import { usePermissionAuthorization } from "@repo/admin-access";
import { useDebounce, usePagination } from "@repo/hooks";
import { usePrtyUnitsPage } from "@property-management/shared/queries/prty-unit.query";
import type { PrtyUnitPageRequest } from "@property-management/shared/types/prty-api.types";
import {
  Button,
  ErrorState,
  Input,
  Label,
  Pagination,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from "@repo/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  MAINT_PERM,
  PRTY_PERM_VIEW_HIERARCHY,
} from "../lib/maint-permission-codes";

export function MaintenanceUnitsPage() {
  const navigate = useNavigate();
  const { hasPermission, isLoading: permLoading } = usePermissionAuthorization();
  const canViewUnits =
    !permLoading && hasPermission(MAINT_PERM.viewUnits);
  const canOpenPropertyApp =
    !permLoading && hasPermission(PRTY_PERM_VIEW_HIERARCHY);

  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPageSize: 20,
  });
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebounce(keyword, 320);
  const debounceResetSkip = useRef(true);
  useEffect(() => {
    if (debounceResetSkip.current) {
      debounceResetSkip.current = false;
      return;
    }
    setPage(1);
  }, [debouncedKeyword, setPage]);

  const pageRequest = useMemo((): PrtyUnitPageRequest => {
    const filter: NonNullable<PrtyUnitPageRequest["filter"]> = {
      status: "MAINTENANCE",
    };
    const q = debouncedKeyword.trim();
    if (q) filter.keyword = q;
    return {
      pageNumber: page,
      pageSize,
      sortBy: "code",
      sortOrder: "ASC",
      filter,
    };
  }, [page, pageSize, debouncedKeyword]);

  const query = usePrtyUnitsPage(pageRequest, {
    enabled: canViewUnits,
  });

  const result = query.data;
  const rows = result?.data ?? [];
  const totalPages = Math.max(1, result?.totalPages ?? 1);
  const totalCount = result?.totalCount ?? rows.length;

  if (permLoading) {
    return (
      <p className="text-sm text-muted-foreground">Checking access…</p>
    );
  }

  if (!canViewUnits) {
    return (
      <div className="rounded-lg border border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
        <p className="font-medium text-foreground">
          Cannot view maintenance units
        </p>
        <p className="mt-2 text-xs">
          You need View Maintenance Units in Roles → Module &amp; permissions.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="max-w-md space-y-2">
        <Label htmlFor="unit-search">Search (maintenance units only)</Label>
        <Input
          id="unit-search"
          placeholder="Code, name, floor…"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
      </div>

      {query.isError ? (
        <ErrorState
          title="Could not load units"
          description={query.error instanceof Error ? query.error.message : "Request failed"}
          onRetry={() => void query.refetch()}
        />
      ) : null}

      {query.isPending && !query.data ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-48 w-full rounded-md" />
        </div>
      ) : null}

      {query.isSuccess ? (
        <>
          <p className="text-sm text-muted-foreground">
            {totalCount} unit{totalCount === 1 ? "" : "s"} in maintenance
            {totalPages > 1 ? ` · Page ${page} of ${totalPages}` : null}
          </p>

          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40">
                <tr>
                  <th className="px-3 py-2 font-medium">Code</th>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Floor</th>
                  <th className="px-3 py-2 font-medium">Type</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => {
                  const unitId = u.id;
                  const canOpenUnitDetail =
                    unitId != null && Number.isFinite(unitId) && unitId > 0;
                  return (
                  <tr
                    key={u.id ?? `${u.code}-${u.floorId}`}
                    tabIndex={canOpenUnitDetail ? 0 : undefined}
                    aria-label={
                      canOpenUnitDetail
                        ? `Open unit ${(u.code ?? "").trim() || `#${unitId}`} in Property management`
                        : undefined
                    }
                    className={
                      canOpenUnitDetail
                        ? "cursor-pointer border-b border-border/80 transition-colors hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                        : "border-b border-border/80 transition-colors hover:bg-muted/80"
                    }
                    onClick={
                      canOpenUnitDetail
                        ? (e) => {
                            if (!(e.target instanceof HTMLElement)) return;
                            if (
                              e.target.closest(
                                "a, button, input, select, textarea, [role='button'], [role='menuitem']",
                              )
                            ) {
                              return;
                            }
                            navigate(`/properties/units/${unitId}`);
                          }
                        : undefined
                    }
                    onKeyDown={
                      canOpenUnitDetail
                        ? (e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              navigate(`/properties/units/${unitId}`);
                            }
                          }
                        : undefined
                    }
                  >
                    <td className="px-3 py-2 font-mono text-xs">{u.code ?? "—"}</td>
                    <td className="px-3 py-2">{u.name ?? "—"}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {u.floorDisplayName ?? (u.floorId != null ? `#${u.floorId}` : "—")}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {u.type?.replaceAll("_", " ") ?? "—"}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No units are currently marked maintenance.
            </p>
          ) : null}

          <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-muted-foreground">
              Showing <span className="font-medium text-foreground">{totalCount === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalCount)}</span> of{" "}
              <span className="font-medium text-foreground">{totalCount}</span> units
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
              pageSize={pageSize}
              onPageSizeChange={(sz) => {
                setPageSize(sz);
                setPage(1);
              }}
              pageSizeOptions={[10, 20, 50]}
            />
          </div>

          <p className="text-xs text-muted-foreground">
            Data from property API{" "}
            <code className="rounded bg-muted px-1 py-0.5">/units/pageable</code> with{" "}
            <code className="rounded bg-muted px-1 py-0.5">status=MAINTENANCE</code>.
            {canOpenPropertyApp ? (
              <>
                {" "}
                Manage units in{" "}
                <Link
                  to="/properties/overall"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Property management
                </Link>
                .
              </>
            ) : (
              <> Open Property management from the sidebar if you have hierarchy access.</>
            )}
          </p>
        </>
      ) : null}
    </div>
  );
}
