import type { ChangeEvent, ReactNode } from "react";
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

export type FormFileInputProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: ReactNode;
  accept?: string;
  disabled?: boolean;
  required?: boolean;
  wrapperClassName?: string;
  labelClassName?: string;
  className?: string;
};

/**
 * Single-file control; field value is {@link File} or `null`. Do not set `value` on the file input (browser constraint).
 */
export function FormFileInput<T extends FieldValues>({
  form,
  name,
  label,
  accept,
  disabled,
  required,
  wrapperClassName,
  labelClassName,
  className,
}: FormFileInputProps<T>) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field: { onChange, onBlur, ref, name: fieldName } }) => (
        <FormItem className={cn(wrapperClassName)}>
          <FormLabel className={cn("text-foreground", labelClassName)}>
            {label}
            {required ? <span className="text-destructive"> *</span> : null}
          </FormLabel>
          <FormControl>
            <Input
              ref={ref}
              type="file"
              name={fieldName}
              accept={accept}
              disabled={disabled}
              required={required}
              className={cn("cursor-pointer rounded-lg", className)}
              onBlur={onBlur}
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                const f = e.target.files?.[0];
                onChange(f ?? null);
              }}
            />
          </FormControl>
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
