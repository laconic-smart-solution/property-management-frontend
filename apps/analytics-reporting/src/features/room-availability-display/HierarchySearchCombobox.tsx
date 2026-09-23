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
  cn,
} from "@repo/ui";
import { Check, ChevronsUpDown } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import {
  usePrtyBuildingsInfiniteSearch,
  usePrtyFloorsInfiniteSearch,
  usePrtyProjectsInfiniteSearch,
} from "./use-prty-hierarchy";

export type HierarchyOption = { id: number; label: string };

type InfiniteQuery = {
  data?: { pages: Array<{ data: unknown[] }> };
  isFetching: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => Promise<unknown>;
};

function ComboboxShell({
  label,
  value,
  disabled,
  placeholder,
  searchPlaceholder,
  emptyText,
  search,
  onSearchChange,
  open,
  onOpenChange,
  infinite,
  children,
}: {
  label: string;
  value: HierarchyOption | null;
  disabled?: boolean;
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  search: string;
  onSearchChange: (value: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  infinite: InfiniteQuery;
  children: ReactNode;
}) {
  function maybeLoadMore(el: HTMLElement) {
    if (!infinite.hasNextPage || infinite.isFetchingNextPage) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight > 32) return;
    void infinite.fetchNextPage();
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) onSearchChange("");
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={label}
          disabled={disabled}
          className="h-9 min-w-44 justify-between rounded-full border-border px-3 font-normal"
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value?.label ?? placeholder}
          </span>
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(20rem,var(--radix-popover-trigger-width))] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={searchPlaceholder}
            value={search}
            onValueChange={onSearchChange}
          />
          <CommandList
            className="max-h-56"
            onScroll={(e) => maybeLoadMore(e.currentTarget)}
          >
            <CommandEmpty>
              {infinite.isFetching && !infinite.data ? "Loading…" : emptyText}
            </CommandEmpty>
            {children}
            {infinite.hasNextPage ? (
              <div className="px-3 py-2 text-center text-[11px] text-muted-foreground">
                {infinite.isFetchingNextPage ? "Loading…" : "Scroll for more"}
              </div>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function OptionItem({
  id,
  label,
  selected,
  onSelect,
}: {
  id: number;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <CommandItem value={`${id}-${label}`} onSelect={onSelect}>
      <Check className={cn("size-4 shrink-0", selected ? "opacity-100" : "opacity-0")} />
      <span className="truncate">{label}</span>
    </CommandItem>
  );
}

export function ProjectHierarchyCombobox({
  value,
  onChange,
}: {
  value: HierarchyOption | null;
  onChange: (next: HierarchyOption | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 320);
  const infinite = usePrtyProjectsInfiniteSearch(debounced, open);
  const items = useMemo(
    () => infinite.data?.pages.flatMap((p) => p.data) ?? [],
    [infinite.data],
  );

  return (
    <ComboboxShell
      label="Project"
      value={value}
      placeholder="Project"
      searchPlaceholder="Search projects…"
      emptyText="No projects found."
      search={search}
      onSearchChange={setSearch}
      open={open}
      onOpenChange={setOpen}
      infinite={infinite}
    >
      <CommandGroup>
        {items.map((row) => {
          const id = row.id;
          if (id == null) return null;
          const label = row.name?.trim() || `Project #${id}`;
          return (
            <OptionItem
              key={id}
              id={id}
              label={label}
              selected={value?.id === id}
              onSelect={() => {
                onChange({ id, label });
                setOpen(false);
              }}
            />
          );
        })}
      </CommandGroup>
    </ComboboxShell>
  );
}

export function BuildingHierarchyCombobox({
  projectId,
  value,
  onChange,
}: {
  projectId: number | null;
  value: HierarchyOption | null;
  onChange: (next: HierarchyOption | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 320);
  const infinite = usePrtyBuildingsInfiniteSearch(projectId, debounced, open);
  const items = useMemo(
    () => infinite.data?.pages.flatMap((p) => p.data) ?? [],
    [infinite.data],
  );

  return (
    <ComboboxShell
      label="Building"
      value={value}
      disabled={projectId == null}
      placeholder="Building"
      searchPlaceholder="Search buildings…"
      emptyText="No buildings found."
      search={search}
      onSearchChange={setSearch}
      open={open}
      onOpenChange={setOpen}
      infinite={infinite}
    >
      <CommandGroup>
        {items.map((row) => {
          const id = row.id;
          if (id == null) return null;
          const label = row.name?.trim() || row.code?.trim() || `Building #${id}`;
          return (
            <OptionItem
              key={id}
              id={id}
              label={label}
              selected={value?.id === id}
              onSelect={() => {
                onChange({ id, label });
                setOpen(false);
              }}
            />
          );
        })}
      </CommandGroup>
    </ComboboxShell>
  );
}

export function FloorHierarchyCombobox({
  buildingId,
  value,
  onChange,
}: {
  buildingId: number | null;
  value: HierarchyOption | null;
  onChange: (next: HierarchyOption | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 320);
  const infinite = usePrtyFloorsInfiniteSearch(buildingId, debounced, open);
  const items = useMemo(
    () => infinite.data?.pages.flatMap((p) => p.data) ?? [],
    [infinite.data],
  );

  return (
    <ComboboxShell
      label="Floor"
      value={value}
      disabled={buildingId == null}
      placeholder="Floor"
      searchPlaceholder="Search floors…"
      emptyText="No floors found."
      search={search}
      onSearchChange={setSearch}
      open={open}
      onOpenChange={setOpen}
      infinite={infinite}
    >
      <CommandGroup>
        {items.map((row) => {
          const id = row.id;
          if (id == null) return null;
          const label =
            row.displayName?.trim() ||
            (row.floorNumber != null ? `Floor ${row.floorNumber}` : `Floor #${id}`);
          return (
            <OptionItem
              key={id}
              id={id}
              label={label}
              selected={value?.id === id}
              onSelect={() => {
                onChange({ id, label });
                setOpen(false);
              }}
            />
          );
        })}
      </CommandGroup>
    </ComboboxShell>
  );
}
