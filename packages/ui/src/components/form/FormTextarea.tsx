import type { ComponentProps, ReactNode } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { cn } from "../../lib/utils";
import { Textarea } from "../ui/textarea";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";

export type FormTextareaProps<T extends FieldValues> = Omit<
  ComponentProps<"textarea">,
  "form" | "name" | "defaultValue"
> & {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: ReactNode;
  wrapperClassName?: string;
  labelClassName?: string;
};

export function FormTextarea<T extends FieldValues>({
  form,
  name,
  label,
  wrapperClassName,
  labelClassName,
  className,
  required,
  ...props
}: FormTextareaProps<T>) {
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
            <Textarea
              {...props}
              {...field}
              value={field.value ?? ""}
              required={required}
              className={cn(
                "min-h-[100px] mt-2 rounded-lg border-input",
                className,
              )}
            />
          </FormControl>
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
