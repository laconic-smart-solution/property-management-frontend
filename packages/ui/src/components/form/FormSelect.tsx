import { Check, ChevronsUpDown } from "lucide-react";
import type { ReactNode } from "react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type {
  ControllerRenderProps,
  FieldValues,
  Path,
  UseFormReturn,
} from "react-hook-form";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../ui/command";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

export type FormSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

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

function valuesEqual(
  fieldVal: unknown,
  optValue: string,
  valueType: "string" | "number",
): boolean {
  if (fieldVal === undefined || fieldVal === null) return false;
  if (valueType === "number") {
    const n = Number(optValue);
    return Number.isFinite(n) && fieldVal === n;
  }
  return String(fieldVal) === optValue;
}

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
        <FormSelectInner<T>
          field={field}
          label={label}
          options={options}
          placeholder={placeholder}
          required={required}
          valueType={valueType}
          wrapperClassName={wrapperClassName}
          labelClassName={labelClassName}
          selectClassName={selectClassName}
          disabled={disabled}
        />
      )}
    />
  );
}

function FormSelectInner<T extends FieldValues>({
  field,
  label,
  options,
  placeholder,
  required,
  valueType,
  wrapperClassName,
  labelClassName,
  selectClassName,
  disabled,
}: {
  field: ControllerRenderProps<T, Path<T>>;
  label: ReactNode;
  options: FormSelectOption[];
  placeholder?: string;
  required?: boolean;
  valueType: "string" | "number";
  wrapperClassName?: string;
  labelClassName?: string;
  selectClassName?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [contentWidth, setContentWidth] = useState<number | undefined>();

  useLayoutEffect(() => {
    if (open && wrapperRef.current) {
      setContentWidth(wrapperRef.current.getBoundingClientRect().width);
    }
  }, [open]);

  const selected = useMemo(() => {
    return options.find((opt) =>
      valuesEqual(field.value, opt.value, valueType),
    );
  }, [field.value, options, valueType]);

  const displayLabel = selected?.label ?? placeholder ?? "Select…";

  return (
    <FormItem className={cn(wrapperClassName)}>
      <FormLabel className={cn("text-foreground", labelClassName)}>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </FormLabel>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) field.onBlur();
        }}
        modal={false}
      >
        <FormControl>
          <div ref={wrapperRef} className="w-full">
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                role="combobox"
                aria-expanded={open}
                disabled={disabled}
                ref={field.ref}
                className={cn(
                  "border-input bg-background mt-2 h-9 w-full justify-between px-3 font-normal shadow-xs hover:bg-background",
                  !selected && "text-muted-foreground",
                  selectClassName,
                )}
              >
                <span className="truncate text-left">{displayLabel}</span>
                <ChevronsUpDown
                  className="ml-2 size-4 shrink-0 opacity-50"
                  aria-hidden
                />
              </Button>
            </PopoverTrigger>
          </div>
        </FormControl>
        <PopoverContent
          className="p-0"
          align="start"
          style={contentWidth ? { width: contentWidth } : undefined}
        >
          <Command
            label={typeof label === "string" ? label : "Select option"}
            shouldFilter={true}
          >
            <CommandInput placeholder="Search…" className="h-9" />
            <CommandList>
              <CommandEmpty>No results.</CommandEmpty>
              <CommandGroup>
                {placeholder ? (
                  <CommandItem
                    value="__repo-ui-form-select-clear__"
                    keywords={[placeholder, "clear", "none", "empty"]}
                    onSelect={() => {
                      field.onChange(undefined);
                      setOpen(false);
                    }}
                  >
                    <span className="text-muted-foreground">{placeholder}</span>
                  </CommandItem>
                ) : null}
                {options.map((opt) => {
                  const isSelected = valuesEqual(
                    field.value,
                    opt.value,
                    valueType,
                  );
                  return (
                    <CommandItem
                      key={opt.value}
                      value={opt.value}
                      keywords={[opt.label, opt.value]}
                      disabled={opt.disabled}
                      onSelect={() => {
                        field.onChange(
                          valueType === "number"
                            ? Number(opt.value)
                            : opt.value,
                        );
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "size-4 shrink-0",
                          isSelected ? "opacity-100" : "opacity-0",
                        )}
                        aria-hidden
                      />
                      <span className="truncate">{opt.label}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <FormMessage className="text-xs" />
    </FormItem>
  );
}
