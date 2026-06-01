import { FormSelect, FormTextInput } from "@repo/ui";
import { useEffect } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";
import {
  calculateContractEndDate,
  SERVICE_CONTRACT_TERM_OPTIONS,
} from "../lib/contract-term";
import type { ServiceContractBaseFormValues } from "../schema/service-contract-base.schema";

export type ContractTermDateFieldsProps = {
  form: UseFormReturn<ServiceContractBaseFormValues>;
};

export function ContractTermDateFields({ form }: ContractTermDateFieldsProps) {
  const startDateWatch = useWatch({ control: form.control, name: "contractStartDate" });
  const termMonthsWatch = useWatch({ control: form.control, name: "contractTermMonths" });

  const termOptions = SERVICE_CONTRACT_TERM_OPTIONS.map((option) => ({
    value: String(option.value),
    label: option.label,
  }));

  useEffect(() => {
    const start = typeof startDateWatch === "string" ? startDateWatch.trim() : "";
    const term =
      typeof termMonthsWatch === "number" && termMonthsWatch > 0
        ? termMonthsWatch
        : Number(termMonthsWatch);
    if (!start || !Number.isFinite(term) || term <= 0) {
      return;
    }
    const endDate = calculateContractEndDate(start, term);
    if (!endDate) {
      return;
    }
    const current = form.getValues("contractEndDate");
    if (current === endDate) {
      return;
    }
    form.setValue("contractEndDate", endDate, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [startDateWatch, termMonthsWatch, form]);

  return (
    <>
      <FormTextInput
        form={form}
        name="contractStartDate"
        label="Start date"
        type="date"
        required
      />
      <FormSelect
        form={form}
        name="contractTermMonths"
        label="Contract term"
        options={termOptions}
        required
      />
      <FormTextInput
        form={form}
        name="contractEndDate"
        label="End date"
        type="date"
        required
        readOnly
        className="cursor-default bg-muted/40"
        title="Calculated from start date and contract term"
      />
    </>
  );
}
