import type { ReactNode } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { cn } from "../../lib/utils";
import { Checkbox } from "../ui/checkbox";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";

export type FormCheckboxProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  required?: boolean;
  wrapperClassName?: string;
  labelClassName?: string;
};

export function FormCheckbox<T extends FieldValues>({
  form,
  name,
  label,
  description,
  disabled,
  required,
  wrapperClassName,
  labelClassName,
}: FormCheckboxProps<T>) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className={cn("space-y-2", wrapperClassName)}>
          <div className="flex flex-row items-start gap-3">
            <FormControl>
              <Checkbox
                checked={Boolean(field.value)}
                onCheckedChange={(v) => field.onChange(v === true)}
                disabled={disabled}
                aria-required={required}
              />
            </FormControl>
            <div className="space-y-1 leading-none">
              <FormLabel className={cn("text-foreground cursor-pointer font-normal", labelClassName)}>
                {label}
                {required ? <span className="text-destructive"> *</span> : null}
              </FormLabel>
              {description ? (
                <p className="text-muted-foreground text-sm">{description}</p>
              ) : null}
            </div>
          </div>
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
