import type { ComponentProps, ReactNode } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { cn } from "../../lib/utils";
import { Input } from "../ui/input";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";

function parseDecimalInput(raw: string): number | "" {
  const trimmed = raw.trim();
  if (trimmed === "") return "";
  const normalized = trimmed.replace(/,/g, "");
  const n = Number.parseFloat(normalized);
  return Number.isFinite(n) ? n : "";
}

export type FormMoneyInputProps<T extends FieldValues> = Omit<
  ComponentProps<"input">,
  "form" | "name" | "defaultValue" | "type" | "inputMode" | "onChange" | "value"
> & {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: ReactNode;
  /** Shown as a trailing suffix in the field (e.g. THB). */
  currencyHint?: string;
  wrapperClassName?: string;
  labelClassName?: string;
  description?: ReactNode;
  min?: number;
  allowEmpty?: boolean;
};

/**
 * Non-negative or empty decimal values for THB / invoice amounts. Stores a number in the form, or `""` when `allowEmpty`.
 */
export function FormMoneyInput<T extends FieldValues>({
  form,
  name,
  label,
  currencyHint = "THB",
  wrapperClassName,
  labelClassName,
  className,
  required,
  description,
  min = 0,
  allowEmpty = false,
  placeholder,
  ...props
}: FormMoneyInputProps<T>) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => {
        const str =
          field.value === "" || field.value === undefined || field.value === null
            ? ""
            : String(field.value);
        return (
          <FormItem className={cn(wrapperClassName)}>
            <div className="space-y-1">
              <FormLabel className={cn("text-foreground", labelClassName)}>
                {label}
                {required ? <span className="text-destructive"> *</span> : null}
              </FormLabel>
              {description ? (
                <p className="text-xs text-muted-foreground">{description}</p>
              ) : null}
            </div>
            <FormControl>
              <div className="relative">
                <Input
                  {...props}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder={placeholder ?? "0.00"}
                  className={cn("rounded-lg border-input pr-14", className)}
                  value={str}
                  onChange={(e) => {
                    const next = parseDecimalInput(e.target.value);
                    if (next === "" && allowEmpty) {
                      field.onChange("");
                      return;
                    }
                    if (next === "") {
                      field.onChange(0);
                      return;
                    }
                    if (Number.isFinite(min) && next < min) {
                      field.onChange(min);
                      return;
                    }
                    field.onChange(next);
                  }}
                  onBlur={field.onBlur}
                  name={field.name}
                  ref={field.ref}
                />
                {currencyHint ? (
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    {currencyHint}
                  </span>
                ) : null}
              </div>
            </FormControl>
            <FormMessage className="text-xs" />
          </FormItem>
        );
      }}
    />
  );
}
