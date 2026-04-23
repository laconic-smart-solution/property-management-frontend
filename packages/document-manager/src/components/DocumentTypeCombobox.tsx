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
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { useDocumentTypesInfiniteSearch } from "../hooks/use-document-types-infinite-search";

export type DocumentTypeComboboxSelection = {
  id: number;
  type: string;
  color: string;
};

type Props = {
  /** Selected code-value `type` string (sent as `documentType` on upload). */
  value: string;
  onSelect: (row: DocumentTypeComboboxSelection) => void;
  displayName?: string;
  displayColor?: string;
  disabled?: boolean;
  prtyApiOrigin: string;
  getAccessToken: () => string | null | undefined;
  /** Restrict choices to these type codes (optional). */
  allowedTypes?: readonly string[];
  /** Same pattern as unit types “Manage unit types”; omit to hide the footer action. */
  manageDialog?: (ctx: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }) => ReactNode;
};

export function DocumentTypeCombobox({
  value,
  onSelect,
  displayName,
  displayColor,
  disabled,
  prtyApiOrigin,
  getAccessToken,
  allowedTypes,
  manageDialog,
}: Props) {
  const [open, setOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 320);

  const infinite = useDocumentTypesInfiniteSearch(debouncedSearch, {
    enabled: open,
    prtyApiOrigin,
    getAccessToken,
  });

  const rawRows = useMemo(
    () => infinite.data?.pages.flatMap((p) => p.items) ?? [],
    [infinite.data],
  );

  const rows = useMemo(() => {
    if (!allowedTypes?.length) return rawRows;
    const allow = new Set(allowedTypes);
    return rawRows.filter((r) => allow.has(r.type));
  }, [allowedTypes, rawRows]);

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const selectedRow = rows.find((r) => r.type === value);
  const label =
    selectedRow?.type ??
    (displayName?.trim() ? displayName : null) ??
    (value.trim() ? value : null);
  const swatchColor =
    selectedRow?.color ?? displayColor ?? undefined;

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
            <span className="flex min-w-0 items-center gap-2">
              {swatchColor ? (
                <span
                  className="inline-block size-2.5 shrink-0 rounded-sm border border-stone-200"
                  style={{ backgroundColor: swatchColor }}
                />
              ) : null}
              <span className="truncate text-left">
                {label ?? "Select document type"}
              </span>
            </span>
            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] p-0"
          align="start"
        >
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Search by name…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>
                {infinite.isFetching && !infinite.data
                  ? "Loading…"
                  : "No document types found."}
              </CommandEmpty>
              <CommandGroup>
                {rows.map((r) => {
                  const id = r.id;
                  const checked = value === r.type;
                  return (
                    <CommandItem
                      key={id}
                      value={`${id}-${r.type ?? ""}`}
                      onSelect={() => {
                        onSelect({
                          id,
                          type: r.type ?? "",
                          color: r.color ?? "#6366f1",
                        });
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "size-4 shrink-0",
                          checked ? "opacity-100" : "opacity-0",
                        )}
                      />
                      <span
                        className="inline-block size-2.5 shrink-0 rounded-sm border border-stone-200"
                        style={{
                          backgroundColor: r.color ?? "#ccc",
                        }}
                      />
                      <span className="truncate">
                        {r.type ?? `Type #${id}`}
                      </span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
              {infinite.hasNextPage ? (
                <div className="border-t border-stone-100 p-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 w-full text-xs"
                    disabled={infinite.isFetchingNextPage}
                    onClick={() => void infinite.fetchNextPage()}
                  >
                    {infinite.isFetchingNextPage ? "Loading…" : "View more"}
                  </Button>
                </div>
              ) : null}
              {manageDialog ? (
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
                    Manage document types
                  </Button>
                </div>
              ) : null}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {manageDialog?.({
        open: manageOpen,
        onOpenChange: setManageOpen,
      })}
    </>
  );
}
