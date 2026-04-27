import { Eye, EyeOff } from "lucide-react";
import type { ComponentProps, HTMLInputTypeAttribute, ReactNode } from "react";
import { useState } from "react";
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

export type FormTextInputProps<T extends FieldValues> = Omit<
  ComponentProps<"input">,
  "form" | "name" | "defaultValue"
> & {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: ReactNode;
  type?: HTMLInputTypeAttribute;
  wrapperClassName?: string;
  labelClassName?: string;
};

export function FormTextInput<T extends FieldValues>({
  form,
  name,
  label,
  type = "text",
  wrapperClassName,
  labelClassName,
  className,
  required,
  ...props
}: FormTextInputProps<T>) {
  const [showPassword, setShowPassword] = useState(false);
  const inputType =
    type === "password" ? (showPassword ? "text" : "password") : type;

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
            <div className="relative mt-2">
              <Input
                {...props}
                {...field}
                type={inputType}
                value={field.value ?? ""}
                required={required}
                className={cn(
                  "rounded-lg border-input pr-10 transition-all",
                  type === "password" && "pr-10",
                  className,
                )}
              />
              {type === "password" ? (
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 z-10 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <Eye className="size-4" />
                  ) : (
                    <EyeOff className="size-4" />
                  )}
                </button>
              ) : null}
            </div>
          </FormControl>
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
