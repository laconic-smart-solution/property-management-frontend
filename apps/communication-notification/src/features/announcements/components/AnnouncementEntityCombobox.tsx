import { useDebounce } from "@repo/hooks";
import {
  Button,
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
import { Check, ChevronsUpDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@communication-notification/lib/cn";
import { useCommEntityInfiniteSearch } from "@communication-notification/shared/queries/comm-prty-entity.query";
import type { AnnouncementEntityType } from "@communication-notification/shared/types/comm-api.types";
import type {
  PrtyBuildingListRow,
  PrtyFloorListRow,
  PrtyProjectListRow,
  PrtyUnitListRow,
} from "@communication-notification/shared/api/lily-prty-api";

function entityPlaceholder(kind: AnnouncementEntityType): string {
  switch (kind) {
    case "PROJECT":
      return "Select project…";
    case "BUILDING":
      return "Select building…";
    case "FLOOR":
      return "Select floor…";
    case "UNIT":
      return "Select unit…";
    default:
      return "Select…";
  }
}

function entitySearchPlaceholder(kind: AnnouncementEntityType): string {
  switch (kind) {
    case "PROJECT":
      return "Search by project name…";
    case "BUILDING":
      return "Search by building name…";
    case "FLOOR":
      return "Search by floor name…";
    case "UNIT":
      return "Search by unit name or code…";
    default:
      return "Search…";
  }
}

function primaryLabel(
  kind: AnnouncementEntityType,
  row: PrtyProjectListRow | PrtyBuildingListRow | PrtyFloorListRow | PrtyUnitListRow,
): string {
  switch (kind) {
    case "PROJECT":
      return (row as PrtyProjectListRow).name?.trim() || `Project #${row.id}`;
    case "BUILDING": {
      const b = row as PrtyBuildingListRow;
      return b.name?.trim() || b.code?.trim() || `Building #${row.id}`;
    }
    case "FLOOR": {
      const f = row as PrtyFloorListRow;
      return f.displayName?.trim() || `Floor #${row.id}`;
    }
    case "UNIT": {
      const u = row as PrtyUnitListRow;
      const name = u.name?.trim();
      const code = u.code?.trim();
      if (name && code) return `${name} (${code})`;
      return name || code || `Unit #${row.id}`;
    }
    default:
      return `#${row.id}`;
  }
}

function subtitle(
  kind: AnnouncementEntityType,
  row: PrtyProjectListRow | PrtyBuildingListRow | PrtyFloorListRow | PrtyUnitListRow,
): string | null {
  switch (kind) {
    case "PROJECT": {
      const p = row as PrtyProjectListRow;
      return p.cityName?.trim() || null;
    }
    case "BUILDING": {
      const b = row as PrtyBuildingListRow;
      const bits = [b.code?.trim(), b.projectName?.trim()].filter(Boolean);
      return bits.length ? bits.join(" · ") : null;
    }
    case "FLOOR": {
      const f = row as PrtyFloorListRow;
      const bits = [
        f.buildingCode?.trim(),
        f.floorNumber != null ? `Fl ${f.floorNumber}` : "",
      ].filter(Boolean);
      return bits.length ? bits.join(" · ") : null;
    }
    case "UNIT": {
      const u = row as PrtyUnitListRow;
      const bits: string[] = [];
      if (u.floorDisplayName?.trim()) bits.push(u.floorDisplayName.trim());
      if (row.id) bits.push(`id ${row.id}`);
      return bits.length ? bits.join(" · ") : null;
    }
    default:
      return null;
  }
}

type Props = {
  entityKind: AnnouncementEntityType;
  value: number | null;
  onChange: (id: number) => void;
  disabled?: boolean;
  invalid?: boolean;
};

export function AnnouncementEntityCombobox({
  entityKind,
  value,
  onChange,
  disabled,
  invalid,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 320);
  const infinite = useCommEntityInfiniteSearch(entityKind, debouncedSearch, {
    enabled: open,
  });

  const rows = useMemo(
    () => infinite.data?.pages.flatMap((p) => p.items) ?? [],
    [infinite.data],
  );

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const selectedRow = rows.find((r) => r.id === value);
  const label =
    selectedRow != null
      ? primaryLabel(entityKind, selectedRow)
      : value != null && value > 0
        ? `${entityKind} #${value}`
        : null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid ?? false}
          disabled={disabled}
          className="h-9 w-full justify-between border-stone-200 font-normal"
        >
          <span className="truncate text-left">{label ?? entityPlaceholder(entityKind)}</span>
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={entitySearchPlaceholder(entityKind)}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>
              {infinite.isFetching && !infinite.data ? "Loading…" : "No results."}
            </CommandEmpty>
            <CommandGroup>
              {rows.map((row) => {
                const checked = value === row.id;
                const sub = subtitle(entityKind, row);
                return (
                  <CommandItem
                    key={row.id}
                    value={`${row.id}-${primaryLabel(entityKind, row)}`}
                    onSelect={() => {
                      onChange(row.id);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn("size-4 shrink-0", checked ? "opacity-100" : "opacity-0")}
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-medium">
                        {primaryLabel(entityKind, row)}
                      </span>
                      {sub ? (
                        <span className="truncate text-xs text-muted-foreground">{sub}</span>
                      ) : null}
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
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

