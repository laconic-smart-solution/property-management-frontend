import {
  asContractApisForFrm,
  MaintenanceRequestFeeTypeCombobox,
  type RentalContractBaseFormValues,
} from "@repo/rental-contract";
import type { RentalContractApis } from "@repo/rental-contract";
import {
  Button,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormTextInput,
} from "@repo/ui";
import { Plus, Trash2 } from "lucide-react";
import { useWatch } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";

type Props = {
  form: UseFormReturn<RentalContractBaseFormValues>;
  apis: RentalContractApis;
};

export function MaintenanceRequestFeesSection({ form, apis }: Props) {
  const contractApis = asContractApisForFrm(apis);
  const maintenanceFeeFields =
    useWatch({ control: form.control, name: "maintenanceRequestFees" }) ?? [];

  const appendMaintenanceFee = () => {
    const current = form.getValues("maintenanceRequestFees") ?? [];
    form.setValue(
      "maintenanceRequestFees",
      [...current, { feeTypeId: 0, customerFeePercentage: 0, ownerFeePercentage: 100 }],
      { shouldDirty: true, shouldValidate: true },
    );
  };

  const removeMaintenanceFee = (index: number) => {
    const current = form.getValues("maintenanceRequestFees") ?? [];
    form.setValue(
      "maintenanceRequestFees",
      current.filter((_, i) => i !== index),
      { shouldDirty: true, shouldValidate: true },
    );
  };

  return (
    <div className="space-y-4 sm:col-span-2 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-semibold text-foreground">Maintenance request fees</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            For each maintenance category, choose the type and how costs split between customer
            and owner (must total 100%).
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0 gap-1.5 self-start sm:self-auto"
          onClick={appendMaintenanceFee}
        >
          <Plus className="size-4" />
          Add fee row
        </Button>
      </div>

      {maintenanceFeeFields.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-8 text-center">
          <p className="text-sm text-foreground">No maintenance fee rows yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Add a row for each request type you bill on this contract (e.g. plumbing, HVAC).
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-4 gap-1.5"
            onClick={appendMaintenanceFee}
          >
            <Plus className="size-4" />
            Add maintenance fee
          </Button>
        </div>
      ) : null}

      <div className="space-y-4">
        {maintenanceFeeFields.map((_, idx) => (
          <div
            key={`fee-${idx}`}
            className="space-y-4 rounded-lg border border-border bg-muted/20 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Fee row {idx + 1}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 gap-1.5 text-destructive hover:text-destructive"
                onClick={() => removeMaintenanceFee(idx)}
              >
                <Trash2 className="size-4" />
                Remove
              </Button>
            </div>

            <FormField
              control={form.control}
              name={`maintenanceRequestFees.${idx}.feeTypeId`}
              render={({ field: feeField }) => (
                <FormItem className="w-full min-w-0 space-y-2">
                  <FormLabel className="text-foreground">
                    Maintenance request type <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <div className="w-full min-w-0 max-w-full">
                      <MaintenanceRequestFeeTypeCombobox
                        apis={contractApis}
                        value={
                          typeof feeField.value === "number" && feeField.value > 0
                            ? feeField.value
                            : null
                        }
                        onSelect={(row) => {
                          form.setValue(`maintenanceRequestFees.${idx}.feeTypeId`, row.id, {
                            shouldDirty: true,
                            shouldTouch: true,
                            shouldValidate: true,
                          });
                          form.clearErrors(`maintenanceRequestFees.${idx}.feeTypeId`);
                        }}
                      />
                    </div>
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <FormTextInput
                  form={form}
                  name={`maintenanceRequestFees.${idx}.customerFeePercentage`}
                  label="Customer fee %"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  required
                />
              </div>
              <div className="min-w-0">
                <FormTextInput
                  form={form}
                  name={`maintenanceRequestFees.${idx}.ownerFeePercentage`}
                  label="Owner fee %"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  required
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
