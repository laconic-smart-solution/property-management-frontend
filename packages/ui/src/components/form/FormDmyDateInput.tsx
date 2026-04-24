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

/** Format a date as DD/MM/YYYY (local). */
export function todayDmyString(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = String(d.getFullYear());
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Insert slashes while typing: supports partial input up to 10 chars `DD/MM/YYYY`.
 * Stored value is the string; validate with a Zod regex in the schema.
 */
function formatDmyAsUserTypes(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export type FormDmyDateInputProps<T extends FieldValues> = Omit<
  ComponentProps<"input">,
  "form" | "name" | "defaultValue" | "type" | "inputMode" | "onChange" | "value" | "maxLength"
> & {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: ReactNode;
  wrapperClassName?: string;
  labelClassName?: string;
  description?: ReactNode;
};

/**
 * Thai invoice-style calendar date: **DD/MM/YYYY** as a single string field.
 */
export function FormDmyDateInput<T extends FieldValues>({
  form,
  name,
  label,
  wrapperClassName,
  labelClassName,
  className,
  required,
  description,
  ...props
}: FormDmyDateInputProps<T>) {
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
              maxLength={10}
              placeholder="24/04/2026"
              className={cn("rounded-lg border-input font-mono", className)}
              value={field.value ?? ""}
              onChange={(e) => {
                field.onChange(formatDmyAsUserTypes(e.target.value));
              }}
            />
          </FormControl>
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
