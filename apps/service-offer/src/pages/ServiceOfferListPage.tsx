import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, ConfirmAlertModal, EmptyState, Input } from "@repo/ui";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "@service-offer/components/PageHeader";
import { ServiceOfferCard } from "@service-offer/features/service-offer/components/ServiceOfferCard";
import { useDebounce } from "@repo/hooks";
import { useSvoDeleteServiceOffer, useSvoServiceOffers } from "@service-offer/shared/queries/svo-service-offer.query";
import type { SvoServiceOffer } from "@service-offer/shared/types/svo-api.types";

function matchesQuery(s: SvoServiceOffer, q: string): boolean {
  if (!q.trim()) return true;
  const t = q.trim().toLowerCase();
  return (
    s.serviceName.toLowerCase().includes(t) ||
    s.serviceCode.toLowerCase().includes(t) ||
    s.description.toLowerCase().includes(t) ||
    s.unitOfMeasurement.toLowerCase().includes(t)
  );
}

export function ServiceOfferListPage() {
  const navigate = useNavigate();
  const { data: services, isLoading, isError, refetch } = useSvoServiceOffers();
  const deleteMut = useSvoDeleteServiceOffer();
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 300);
  const [deleting, setDeleting] = useState<SvoServiceOffer | null>(null);

  const filtered = useMemo(() => {
    const list = services ?? [];
    return list.filter((s) => matchesQuery(s, debounced));
  }, [services, debounced]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-4 pb-10 sm:p-6 lg:p-8">
      <PageHeader
        title="Service offers"
        description="Create and maintain sellable services, pricing, and agreement templates. Data is stored in the Lily service-offer API."
        actions={
          <Button
            type="button"
            className="gap-2"
            onClick={() => navigate("new", { relative: "path" })}
          >
            <Plus className="size-4" />
            Add service
          </Button>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, code, or description"
          className="pl-9"
          aria-label="Filter services"
        />
      </div>

      {isError ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <p className="font-medium text-destructive">Could not load services.</p>
          <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading services…</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={debounced.trim() ? "No matching services" : "No services yet"}
          description={
            debounced.trim()
              ? "Try a different search or clear the filter."
              : "Add a service to see it in the catalog."
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <li key={s.id}>
              <ServiceOfferCard
                service={s}
                onView={() => navigate(s.id, { relative: "path" })}
                onEdit={() => navigate(`${s.id}/edit`, { relative: "path" })}
                onDelete={() => setDeleting(s)}
              />
            </li>
          ))}
        </ul>
      )}

      <ConfirmAlertModal
        open={deleting != null}
        onOpenChange={(o) => {
          if (!o) setDeleting(null);
        }}
        title="Delete this service?"
        description={
          deleting
            ? `“${deleting.serviceName}” will be soft-deleted in the system.`
            : undefined
        }
        destructive
        confirmLabel="Delete"
        pending={deleteMut.isPending}
        onConfirm={async () => {
          if (!deleting) return;
          await deleteMut.mutateAsync(deleting.id);
        }}
      />
    </div>
  );
}
