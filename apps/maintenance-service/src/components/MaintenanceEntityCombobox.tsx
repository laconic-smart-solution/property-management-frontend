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
import { usePrtyBuildingsPage } from "@property-management/shared/queries/prty-building.query";
import { usePrtyFloorsPage } from "@property-management/shared/queries/prty-floor.query";
import { usePrtyProjectsPage } from "@property-management/shared/queries/prty-project.query";
import { usePrtyUnitsPage } from "@property-management/shared/queries/prty-unit.query";
import { Check, ChevronsUpDown } from "lucide-react";
import { useMemo, useState } from "react";
import type { MaintenanceTicketEntityType } from "../shared/maintenance.types";

type EntityOption = {
  id: number;
  label: string;
  subtitle?: string;
};

type Props = {
  entityType: MaintenanceTicketEntityType;
  value: number | null;
  onChange: (id: number) => void;
  invalid?: boolean;
};

function placeholder(type: MaintenanceTicketEntityType): string {
  switch (type) {
    case "PROJECT":
      return "Select project...";
    case "BUILDING":
      return "Select building...";
    case "FLOOR":
      return "Select floor...";
    case "UNIT":
      return "Select unit...";
  }
}

export function MaintenanceEntityCombobox({ entityType, value, onChange, invalid }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const q = useDebounce(search, 300);

  const projectsQ = usePrtyProjectsPage(
    { pageNumber: 1, pageSize: 20, sortBy: "name", sortOrder: "ASC", filter: q ? { name: q } : {} },
    { enabled: open && entityType === "PROJECT" },
  );
  const buildingsQ = usePrtyBuildingsPage(
    { pageNumber: 1, pageSize: 20, sortBy: "name", sortOrder: "ASC", filter: q ? { name: q } : {} },
    { enabled: open && entityType === "BUILDING" },
  );
  const floorsQ = usePrtyFloorsPage(
    {
      pageNumber: 1,
      pageSize: 20,
      sortBy: "displayName",
      sortOrder: "ASC",
      filter: q ? { displayName: q } : {},
    },
    { enabled: open && entityType === "FLOOR" },
  );
  const unitsQ = usePrtyUnitsPage(
    { pageNumber: 1, pageSize: 20, sortBy: "name", sortOrder: "ASC", filter: q ? { keyword: q } : {} },
    { enabled: open && entityType === "UNIT" },
  );

  const options = useMemo<EntityOption[]>(() => {
    if (entityType === "PROJECT") {
      return (projectsQ.data?.data ?? []).flatMap((r) =>
        r.id != null
          ? [{ id: r.id, label: r.name?.trim() || `Project #${r.id}`, subtitle: r.cityName ?? undefined }]
          : [],
      );
    }
    if (entityType === "BUILDING") {
      return (buildingsQ.data?.data ?? []).flatMap((r) =>
        r.id != null
          ? [
              {
                id: r.id,
                label: r.name?.trim() || r.code?.trim() || `Building #${r.id}`,
                subtitle: [r.code?.trim(), r.projectName?.trim()].filter(Boolean).join(" · ") || undefined,
              },
            ]
          : [],
      );
    }
    if (entityType === "FLOOR") {
      return (floorsQ.data?.data ?? []).flatMap((r) =>
        r.id != null
          ? [
              {
                id: r.id,
                label: r.displayName?.trim() || `Floor #${r.id}`,
                subtitle:
                  [r.buildingCode?.trim(), r.floorNumber != null ? `Fl ${r.floorNumber}` : ""]
                    .filter(Boolean)
                    .join(" · ") || undefined,
              },
            ]
          : [],
      );
    }
    return (unitsQ.data?.data ?? []).flatMap((r) =>
      r.id != null
        ? [
            {
              id: r.id,
              label: r.name?.trim() || r.code?.trim() || `Unit #${r.id}`,
              subtitle: [r.code?.trim(), r.floorDisplayName?.trim()].filter(Boolean).join(" · ") || undefined,
            },
          ]
        : [],
    );
  }, [entityType, projectsQ.data, buildingsQ.data, floorsQ.data, unitsQ.data]);

  const selected = options.find((o) => o.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-10 w-full justify-between font-normal"
          aria-invalid={invalid}
        >
          <span className="truncate">{selected?.label ?? placeholder(entityType)}</span>
          <ChevronsUpDown className="size-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput value={search} onValueChange={setSearch} placeholder={`Search ${entityType.toLowerCase()}...`} />
          <CommandList>
            <CommandEmpty>No results.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.id}
                  value={`${option.id}-${option.label}`}
                  onSelect={() => {
                    onChange(option.id);
                    setOpen(false);
                  }}
                >
                  <Check className={`size-4 ${value === option.id ? "opacity-100" : "opacity-0"}`} />
                  <span className="min-w-0">
                    <span className="block truncate">{option.label}</span>
                    {option.subtitle ? (
                      <span className="block truncate text-xs text-muted-foreground">{option.subtitle}</span>
                    ) : null}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
