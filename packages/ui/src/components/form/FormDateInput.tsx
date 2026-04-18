import { parseDate } from "chrono-node";
import { CalendarIcon } from "lucide-react";
import type { ComponentProps, HTMLInputTypeAttribute, ReactNode } from "react";
import { useMemo, useState } from "react";
import type {
  ControllerProps,
  FieldValues,
  Path,
  UseFormReturn,
} from "react-hook-form";
import type { Matcher } from "react-day-picker";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { Calendar } from "../ui/calendar";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";
import { Input } from "../ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

export type FormDateInputProps<T extends FieldValues> = Omit<
  ComponentProps<"input">,
  "form" | "name" | "defaultValue"
> & {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: string | ReactNode;
  type?: HTMLInputTypeAttribute;
  wrapperClassName?: string;
  labelClassName?: string;
  disabled?: boolean;
  disabledDate?: { before?: Date; after?: Date };
  rules?: ControllerProps<T, Path<T>>["rules"];
};

function toIsoDate(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function FormDateInput<T extends FieldValues>({
  form,
  name,
  label,
  type,
  wrapperClassName,
  labelClassName,
  className,
  required,
  disabled,
  disabledDate,
  rules,
  ...props
}: FormDateInputProps<T>) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<Date | undefined>(new Date());

  const calendarDisabled = useMemo((): Matcher | Matcher[] | undefined => {
    if (disabled) return true;
    const matchers: Matcher[] = [];
    if (disabledDate?.before != null) {
      matchers.push({ before: disabledDate.before });
    }
    if (disabledDate?.after != null) {
      matchers.push({ after: disabledDate.after });
    }
    if (matchers.length === 0) return undefined;
    return matchers.length === 1 ? matchers[0]! : matchers;
  }, [disabled, disabledDate?.before, disabledDate?.after]);

  return (
    <FormField
      control={form.control}
      name={name}
      rules={rules}
      render={({ field }) => {
        const rawValue = field.value as unknown;
        const parsedDate =
          rawValue instanceof Date
            ? rawValue
            : typeof rawValue === "string" && rawValue.trim()
              ? (parseDate(rawValue) ?? undefined)
              : undefined;

        return (
          <FormItem className={cn(wrapperClassName)}>
            <FormLabel className={cn("text-foreground", labelClassName)}>
              {label}
              {required ? <span className="text-destructive"> *</span> : null}
            </FormLabel>
            <FormControl>
              <div className="relative">
                <Input
                  disabled={disabled}
                  {...props}
                  {...field}
                  type={type ?? "text"}
                  value={field.value ?? ""}
                  placeholder={props.placeholder ?? "Tomorrow or next week"}
                  className={cn("bg-background pr-10", className)}
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    field.onChange(nextValue);
                    const typedDate = parseDate(nextValue);
                    if (typedDate) {
                      setMonth(typedDate);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      setOpen(true);
                    }
                  }}
                />
                <Popover open={open} onOpenChange={setOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      className="absolute right-2 top-1/2 size-6 -translate-y-1/2 p-0"
                    >
                      <CalendarIcon className="size-3.5" />
                      <span className="sr-only">Select date</span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    className="w-auto overflow-hidden p-0"
                    align="end"
                  >
                    <Calendar
                      mode="single"
                      selected={parsedDate}
                      captionLayout="dropdown"
                      month={month}
                      onMonthChange={setMonth}
                      onSelect={(selectedDate) => {
                        if (!selectedDate) return;
                        field.onChange(toIsoDate(selectedDate));
                        setOpen(false);
                      }}
                      disabled={calendarDisabled}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </FormControl>
            <FormMessage className="text-xs" />
          </FormItem>
        );
      }}
    />
  );
}
