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

const DIGITS_MAX = 13;

function normalizeThaiTaxIdInput(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, DIGITS_MAX);
}

export type FormThaiTaxIdInputProps<T extends FieldValues> = Omit<
  ComponentProps<"input">,
  "form" | "name" | "defaultValue" | "type" | "inputMode" | "maxLength" | "onChange" | "value"
> & {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: ReactNode;
  wrapperClassName?: string;
  labelClassName?: string;
  description?: ReactNode;
};

/**
 * 13-digit Thai tax identification number; strips non-digits and caps length.
 */
export function FormThaiTaxIdInput<T extends FieldValues>({
  form,
  name,
  label,
  wrapperClassName,
  labelClassName,
  className,
  required,
  description,
  ...props
}: FormThaiTaxIdInputProps<T>) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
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
            <Input
              {...props}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={DIGITS_MAX}
              placeholder="0105567015789"
              className={cn("rounded-lg border-input font-mono", className)}
              value={field.value ?? ""}
              onChange={(e) => {
                field.onChange(normalizeThaiTaxIdInput(e.target.value));
              }}
            />
          </FormControl>
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
