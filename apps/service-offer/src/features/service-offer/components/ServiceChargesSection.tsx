import {
  Button,
  Checkbox,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMoneyInput,
  FormSelect,
  FormTextInput,
} from "@repo/ui";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import type { SvoServiceOfferFormValues } from "@service-offer/features/service-offer/schemas/service-offer-form.schema";
import {
  SVO_CHARGE_TYPE_OPTIONS,
  SVO_PAYMENT_TIMING_OPTIONS,
  SVO_PRICING_TYPE_OPTIONS,
} from "@service-offer/features/service-offer/lib/svo-charge-labels";

function formatThb(n: number): string {
  try {
    return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(n);
  } catch {
    return String(n);
  }
}

function ChargeRowFlags({
  form,
  index,
}: {
  form: UseFormReturn<SvoServiceOfferFormValues>;
  index: number;
}) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 sm:pb-2">
      <FormField
        control={form.control}
        name={`charges.${index}.isTaxable`}
        render={({ field }) => (
          <FormItem className="flex flex-row items-center gap-2 space-y-0">
            <FormControl>
              <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
            </FormControl>
            <FormLabel className="text-sm font-normal whitespace-nowrap">Taxable</FormLabel>
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name={`charges.${index}.isOptional`}
        render={({ field }) => (
          <FormItem className="flex flex-row items-center gap-2 space-y-0">
            <FormControl>
              <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
            </FormControl>
            <FormLabel className="text-sm font-normal whitespace-nowrap">Optional</FormLabel>
          </FormItem>
        )}
      />
    </div>
  );
}

export function ServiceChargesSection({
  form,
  fields,
  append,
  remove,
}: {
  form: UseFormReturn<SvoServiceOfferFormValues>;
  fields: { id: string }[];
  append: (value: SvoServiceOfferFormValues["charges"][number]) => void;
  remove: (index: number) => void;
}) {
  const chargesWatch = useWatch({ control: form.control, name: "charges" });
  const fixedSubtotal =
    chargesWatch?.reduce((sum, row) => {
      if (row?.pricingType !== "FIXED") return sum;
      const amt = Number(row?.amount);
      return sum + (Number.isFinite(amt) ? amt : 0);
    }, 0) ?? 0;

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">Default service charges</p>
        <p className="text-xs text-muted-foreground">
          Fee breakdown and payment timing for this catalog service. Used as defaults on contracts. Standard price
          is set separately above.
        </p>
      </div>

      {fields.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No default charges yet. Add rows for rent, utilities, deposits, or other fees.
        </p>
      ) : (
        <ul className="space-y-2">
          {fields.map((arrField, index) => {
            const timing = chargesWatch?.[index]?.paymentTiming;
            const isCustom = timing === "CUSTOM";
            return (
              <li
                key={arrField.id}
                className="list-none rounded-md border border-border/80 bg-background/80 p-3 shadow-sm"
              >
                {/* Row 1: identity + money + remove (aligned with inputs) */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_2.75rem] lg:items-end">
                  <FormTextInput
                    form={form}
                    name={`charges.${index}.chargeName`}
                    label="Charge name"
                    placeholder="e.g. Electricity"
                  />
                  <FormSelect
                    form={form}
                    name={`charges.${index}.chargeType`}
                    label="Type"
                    options={SVO_CHARGE_TYPE_OPTIONS}
                    required
                  />
                  <FormMoneyInput
                    form={form}
                    name={`charges.${index}.amount`}
                    label="Amount"
                    currencyHint="THB"
                  />
                  <FormSelect
                    form={form}
                    name={`charges.${index}.pricingType`}
                    label="Pricing"
                    options={SVO_PRICING_TYPE_OPTIONS}
                    required
                  />
                  <div className="flex justify-end sm:col-span-2 lg:col-span-1 lg:justify-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9 shrink-0 text-muted-foreground hover:text-destructive"
                      aria-label="Remove charge"
                      onClick={() => remove(index)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>

                {/* Row 2: timing + flags */}
                <div className="mt-3 grid grid-cols-1 gap-3 border-t border-border/60 pt-3 sm:grid-cols-2 lg:grid-cols-[11rem_minmax(0,1fr)_auto] lg:items-end">
                  <FormSelect
                    form={form}
                    name={`charges.${index}.paymentTiming`}
                    label="When due"
                    options={SVO_PAYMENT_TIMING_OPTIONS}
                    required
                  />
                  <FormTextInput
                    form={form}
                    name={`charges.${index}.paymentTimingNote`}
                    label={isCustom ? "Timing detail" : "Extra detail (optional)"}
                    placeholder={
                      isCustom ? "e.g. 15th of each month" : "e.g. Within 7 days of meter reading"
                    }
                    required={isCustom}
                  />
                  <ChargeRowFlags form={form} index={index} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() =>
            append({
              chargeName: "",
              chargeType: "UTILITY",
              amount: 0,
              pricingType: "PER_USAGE",
              paymentTiming: "END_OF_MONTH",
              paymentTimingNote: "",
              isTaxable: true,
              isOptional: false,
            })
          }
        >
          <Plus className="size-4" />
          Add charge
        </Button>
        {fields.length > 0 ? (
          <p className="text-xs text-muted-foreground">
            Fixed subtotal:{" "}
            <span className="font-medium tabular-nums text-foreground">฿{formatThb(fixedSubtotal)}</span>
            <span className="ms-1 text-muted-foreground">(standard price is separate)</span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
