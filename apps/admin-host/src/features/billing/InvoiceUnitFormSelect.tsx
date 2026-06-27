import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Popover,
  PopoverContent,
  PopoverTrigger,
  cn,
} from "@repo/ui";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { InvoiceUnitCreateDialog } from "@/features/billing/InvoiceUnitCreateDialog";
import { useLilyInvoiceUnits } from "@/shared/queries/lily-invoice-unit.query";

export type InvoiceUnitFormSelectProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  name: Path<T>;
  label?: string;
  required?: boolean;
  disabled?: boolean;
};

export function InvoiceUnitFormSelect<T extends FieldValues>({
  form,
  name,
  label = "Unit",
  required,
  disabled,
}: InvoiceUnitFormSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const unitsQ = useLilyInvoiceUnits({ enabled: open || createOpen });

  const options = useMemo(() => {
    const rows = unitsQ.data ?? [];
    return rows
      .map((row) => {
        const type = row.type?.trim();
        if (!type) return null;
        return { value: type, label: type };
      })
      .filter((row): row is { value: string; label: string } => row != null);
  }, [unitsQ.data]);

  return (
    <>
      <FormField
        control={form.control}
        name={name}
        render={({ field }) => {
          const currentValue =
            typeof field.value === "string" ? field.value.trim() : "";
          const selected = options.find((opt) => opt.value === currentValue);
          const displayLabel =
            selected?.label ??
            (currentValue.length > 0 ? currentValue : null) ??
            "Select unit";

          return (
            <FormItem>
              <FormLabel className="text-foreground">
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
                        !currentValue && "text-muted-foreground",
                      )}
                    >
                      <span className="truncate text-left">{displayLabel}</span>
                      <ChevronsUpDown
                        className="ml-2 size-4 shrink-0 opacity-50"
                        aria-hidden
                      />
                    </Button>
                  </PopoverTrigger>
                </FormControl>
                <PopoverContent
                  className="w-[var(--radix-popover-trigger-width)] p-0"
                  align="start"
                >
                  <Command shouldFilter={true}>
                    <CommandInput placeholder="Search…" className="h-9" />
                    <CommandList>
                      <CommandEmpty>
                        {unitsQ.isFetching ? "Loading…" : "No units found."}
                      </CommandEmpty>
                      <CommandGroup>
                        {options.map((opt) => {
                          const isSelected = currentValue === opt.value;
                          return (
                            <CommandItem
                              key={opt.value}
                              value={opt.value}
                              keywords={[opt.label, opt.value]}
                              onSelect={() => {
                                field.onChange(opt.value);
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
                      <div className="border-t border-stone-100 p-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 w-full gap-1.5 text-xs"
                          onClick={() => {
                            setOpen(false);
                            setCreateOpen(true);
                          }}
                        >
                          <Plus className="size-3.5" />
                          Add more
                        </Button>
                      </div>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              <FormMessage className="text-xs" />
            </FormItem>
          );
        }}
      />

      <InvoiceUnitCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(unitType) => {
          form.setValue(name, unitType as T[Path<T>], {
            shouldDirty: true,
            shouldValidate: true,
          });
        }}
      />
    </>
  );
}
