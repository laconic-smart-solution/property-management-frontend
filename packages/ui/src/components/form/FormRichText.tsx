import type { ReactNode } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { cn } from "../../lib/utils";
import { RichTextEditor } from "../rich-text/RichTextEditor";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";

export type FormRichTextProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: ReactNode;
  required?: boolean;
  wrapperClassName?: string;
  labelClassName?: string;
  placeholder?: string;
  disabled?: boolean;
};

/** Rich HTML field (TipTap) bound to react-hook-form; values are HTML strings like `<p>...</p>`. */
export function FormRichText<T extends FieldValues>({
  form,
  name,
  label,
  required,
  wrapperClassName,
  labelClassName,
  placeholder,
  disabled,
}: FormRichTextProps<T>) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem className={cn(wrapperClassName)}>
          <FormLabel className={cn("text-foreground", labelClassName)}>
            {label}
            {required ? <span className="text-destructive"> *</span> : null}
          </FormLabel>
          <FormControl>
            <RichTextEditor
              value={typeof field.value === "string" ? field.value : ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              disabled={disabled}
              invalid={Boolean(fieldState.error)}
              placeholder={placeholder}
              className="mt-2"
            />
          </FormControl>
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
