import { useDebounce } from "@repo/hooks";
import {
  Button,
  cn,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@repo/ui";
import { Check, ChevronsUpDown, Layers } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ContractApis } from "../api/create-contract-apis";
import { useMaintenanceRequestFeeTypesQuery } from "../hooks/use-service-contract-queries";
import { MaintenanceRequestFeeTypesManageDialog } from "./MaintenanceRequestFeeTypesManageDialog";

type Props = {
  apis: ContractApis;
  value: number | null;
  displayName?: string;
  onSelect: (row: { id: number; name: string }) => void;
  disabled?: boolean;
};

export function MaintenanceRequestFeeTypeCombobox({
  apis,
  value,
  displayName,
  onSelect,
  disabled,
}: Props) {
  const [open, setOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);
  const feeTypesQ = useMaintenanceRequestFeeTypesQuery(apis, {
    enabled: open || manageOpen,
  });

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const rows = useMemo(() => {
    const all = feeTypesQ.data ?? [];
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return all;
    return all.filter((r) => r.name.toLowerCase().includes(q));
  }, [debouncedSearch, feeTypesQ.data]);

  const selected = (feeTypesQ.data ?? []).find((r) => r.id === value);
  const label =
    selected?.name ??
    (displayName?.trim() ? displayName : null) ??
    (value != null ? `Type #${value}` : null);

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className="h-9 w-full justify-between border-stone-200 font-normal"
          >
            <span className="truncate text-left">{label ?? "Select..."}</span>
            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] p-0"
          align="start"
        >
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Search..."
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>
                {feeTypesQ.isLoading ? "Loading..." : "No results."}
              </CommandEmpty>
              <CommandGroup>
                {rows.map((r) => {
                  const checked = value === r.id;
                  return (
                    <CommandItem
                      key={r.id}
                      value={`${r.id}-${r.name}`}
                      onSelect={() => {
                        onSelect({ id: r.id, name: r.name });
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "size-4 shrink-0",
                          checked ? "opacity-100" : "opacity-0",
                        )}
                      />
                      <span className="truncate">{r.name}</span>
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
                    setManageOpen(true);
                  }}
                >
                  <Layers className="size-3.5" />
                  Manage maintenance request types
                </Button>
              </div>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <MaintenanceRequestFeeTypesManageDialog
        open={manageOpen}
        onOpenChange={setManageOpen}
        apis={apis}
      />
    </>
  );
}
