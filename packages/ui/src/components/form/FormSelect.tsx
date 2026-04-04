import type { ReactNode } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { cn } from "../../lib/utils";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";

export type FormSelectOption = { value: string; label: string; disabled?: boolean };

export type FormSelectProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: ReactNode;
  options: FormSelectOption[];
  placeholder?: string;
  required?: boolean;
  /** When `"number"`, option values are parsed with `Number()` for RHF + zod `coerce.number()`. */
  valueType?: "string" | "number";
  wrapperClassName?: string;
  labelClassName?: string;
  selectClassName?: string;
  disabled?: boolean;
};

export function FormSelect<T extends FieldValues>({
  form,
  name,
  label,
  options,
  placeholder,
  required,
  valueType = "string",
  wrapperClassName,
  labelClassName,
  selectClassName,
  disabled,
}: FormSelectProps<T>) {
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
            <select
              disabled={disabled}
              value={
                field.value === undefined || field.value === null
                  ? ""
                  : String(field.value)
              }
              onChange={(e) => {
                const v = e.target.value;
                if (v === "") {
                  field.onChange(undefined);
                  return;
                }
                field.onChange(
                  valueType === "number" ? Number(v) : v,
                );
              }}
              onBlur={field.onBlur}
              name={field.name}
              ref={field.ref}
              className={cn(
                "border-input bg-background h-9 w-full rounded-md border px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
                selectClassName,
              )}
            >
              {placeholder ? (
                <option value="">{placeholder}</option>
              ) : null}
              {options.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  disabled={opt.disabled}
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </FormControl>
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
