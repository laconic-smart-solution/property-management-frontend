import {
  Button,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from "@repo/ui";
import { Plus, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import type { ServiceContractBaseFormValues } from "../schema/service-contract-base.schema";

export type ContractPaymentTermsSectionProps = {
  form: UseFormReturn<ServiceContractBaseFormValues>;
  billingCycle: string;
  serviceIds: number[];
  serviceLabels: Record<number, string>;
  showPrefillBanner?: boolean;
  onTermsEdited?: () => void;
};

function groupSum(
  terms: Array<{ serviceOfferId?: number; paymentPercent: number }>,
  serviceOfferId: number,
): number {
  return terms
    .filter((t) => t.serviceOfferId === serviceOfferId)
    .reduce((s, t) => s + Number(t.paymentPercent ?? 0), 0);
}

export function ContractPaymentTermsSection({
  form,
  billingCycle,
  serviceIds,
  serviceLabels,
  showPrefillBanner = false,
  onTermsEdited,
}: ContractPaymentTermsSectionProps) {
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "paymentTerms",
  });

  const termsWatch = form.watch("paymentTerms") ?? [];

  const indicesByService = useMemo(() => {
    const map = new Map<number, number[]>();
    fields.forEach((f, index) => {
      const sid = termsWatch[index]?.serviceOfferId;
      if (sid == null || sid <= 0) {
        return;
      }
      const list = map.get(sid) ?? [];
      list.push(index);
      map.set(sid, list);
    });
    return map;
  }, [fields, termsWatch]);

  if (billingCycle !== "CUSTOM") {
    return null;
  }

  const ungroupedIndices = fields
    .map((_, index) => index)
    .filter((index) => {
      const sid = termsWatch[index]?.serviceOfferId;
      return sid == null || sid <= 0 || !serviceIds.includes(sid);
    });

  const serviceGroups =
    serviceIds.length > 0
      ? serviceIds
      : [...new Set(termsWatch.map((t) => t.serviceOfferId).filter((id): id is number => id != null && id > 0))];

  function labelForService(id: number): string {
    return serviceLabels[id]?.trim() || `Service #${id}`;
  }

  function renderMilestoneRow(index: number) {
    const groupId = termsWatch[index]?.serviceOfferId;
    const groupIndices =
      groupId != null && groupId > 0 ? (indicesByService.get(groupId) ?? [index]) : [index];
    const canRemove = groupIndices.length > 1;

    return (
      <div
        key={fields[index]?.id ?? index}
        className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
      >
        <FormField
          control={form.control}
          name={`paymentTerms.${index}.deliverables`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Deliverables</FormLabel>
              <FormControl>
                <Input
                  className="h-9"
                  placeholder="e.g. Phase 1 delivery, final handover"
                  {...field}
                  value={field.value ?? ""}
                  onChange={(e) => {
                    onTermsEdited?.();
                    field.onChange(e.target.value);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name={`paymentTerms.${index}.paymentPercent`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Payment amount %</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  className="h-9"
                  value={Number.isFinite(field.value) ? String(field.value) : ""}
                  onChange={(e) => {
                    onTermsEdited?.();
                    const v = e.target.value;
                    field.onChange(v === "" ? 0 : Number(v));
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-9 shrink-0 text-muted-foreground"
          disabled={!canRemove}
          aria-label="Remove milestone"
          onClick={() => {
            onTermsEdited?.();
            remove(index);
          }}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:col-span-2">
      {showPrefillBanner ? (
        <p className="rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-xs text-muted-foreground">
          Milestones loaded from service defaults — you can edit them before saving.
        </p>
      ) : null}

      {typeof form.formState.errors.paymentTerms?.message === "string" ? (
        <p className="text-sm text-destructive">{form.formState.errors.paymentTerms.message}</p>
      ) : null}

      {serviceGroups.map((serviceId) => {
        const indices = indicesByService.get(serviceId) ?? [];
        const sum = groupSum(termsWatch, serviceId);
        return (
          <section
            key={serviceId}
            className="space-y-3 rounded-lg border border-border bg-muted/20 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-foreground">{labelForService(serviceId)}</p>
                <p className="text-xs text-muted-foreground">
                  Payment milestones for this service (must total 100%).
                </p>
              </div>
              <p
                className={
                  Math.abs(sum - 100) > 0.01
                    ? "text-xs font-medium text-amber-700"
                    : "text-xs text-muted-foreground"
                }
              >
                Total: {sum.toFixed(2)}%
              </p>
            </div>
            <div className="space-y-3">
              {indices.length === 0 ? (
                <p className="text-xs text-muted-foreground">No milestones yet for this service.</p>
              ) : (
                indices.map((index) => renderMilestoneRow(index))
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() => {
                onTermsEdited?.();
                append({
                  serviceOfferId: serviceId,
                  deliverables: "",
                  paymentPercent: 0,
                });
              }}
            >
              <Plus className="size-4" />
              Add milestone
            </Button>
          </section>
        );
      })}

      {ungroupedIndices.length > 0 ? (
        <section className="space-y-3 rounded-lg border border-dashed border-border p-4">
          <p className="text-sm font-medium text-foreground">Other milestones</p>
          {ungroupedIndices.map((index) => renderMilestoneRow(index))}
        </section>
      ) : null}

      {serviceGroups.length === 0 && fields.length === 0 ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => {
            onTermsEdited?.();
            append({ deliverables: "", paymentPercent: 100 });
          }}
        >
          <Plus className="size-4" />
          Add milestone
        </Button>
      ) : null}
    </div>
  );
}
