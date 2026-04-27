import type { ReactNode } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { cn } from "../../lib/utils";
import { Label } from "../ui/label";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";
import type { FormSelectOption } from "./FormSelect";

export type FormRadioGroupProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: ReactNode;
  options: FormSelectOption[];
  required?: boolean;
  disabled?: boolean;
  /** `vertical` stacks options; `horizontal` uses a row wrap. */
  layout?: "vertical" | "horizontal";
  wrapperClassName?: string;
  labelClassName?: string;
};

export function FormRadioGroup<T extends FieldValues>({
  form,
  name,
  label,
  options,
  required,
  disabled,
  layout = "vertical",
  wrapperClassName,
  labelClassName,
}: FormRadioGroupProps<T>) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className={cn(wrapperClassName)}>
          <FormLabel className={cn("text-foreground", labelClassName)}>
            {label}
            {required ? <span className="text-destructive"> *</span> : null}
          </FormLabel>
          <FormControl>
            <RadioGroup
              disabled={disabled}
              onValueChange={field.onChange}
              value={field.value != null && field.value !== "" ? String(field.value) : undefined}
              className={cn(
                layout === "horizontal" ? "flex flex-wrap gap-4" : "grid gap-3",
              )}
            >
              {options.map((opt) => {
                const id = `${String(name)}-${opt.value}`;
                return (
                  <div key={opt.value} className="flex items-center gap-2">
                    <RadioGroupItem value={opt.value} id={id} disabled={opt.disabled} />
                    <Label htmlFor={id} className="cursor-pointer font-normal">
                      {opt.label}
                    </Label>
                  </div>
                );
              })}
            </RadioGroup>
          </FormControl>
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
