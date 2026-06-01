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
import { useEffect, useMemo, useState } from "react";
import { lilyUserPrimaryLabel, lilyUserSubtitle } from "@/shared/lib/lily-user-display";
import { useLilyUserById, useLilyUsersInfiniteSearch } from "@/shared/queries/lily-users.query";
import type { LilyUserDto } from "@/shared/types/lily-user.types";

type Props = {
  value: number | null;
  onChange: (userId: number, user?: LilyUserDto) => void;
  disabled?: boolean;
  invalid?: boolean;
  organizationId?: number | null;
};

export function LilyUserCombobox({
  value,
  onChange,
  disabled,
  invalid,
  organizationId = null,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 320);

  const infinite = useLilyUsersInfiniteSearch(debouncedSearch, {
    enabled: open,
    organizationId,
  });

  const rows = useMemo(
    () => infinite.data?.pages.flatMap((p) => p.items) ?? [],
    [infinite.data],
  );

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const selectedFromList = rows.find((r) => r.id === value);
  const selectedByIdQ = useLilyUserById(
    selectedFromList == null && value != null && value > 0 ? value : null,
  );
  const selectedUser = selectedFromList ?? selectedByIdQ.data ?? null;
  const label =
    selectedUser != null
      ? lilyUserPrimaryLabel(selectedUser)
      : value != null && value > 0
        ? `User #${value}`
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
          <span className="truncate text-left">
            {label ?? "Select customer user…"}
          </span>
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search by name, @username, or email…"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>
              {infinite.isFetching && !infinite.data ? "Loading…" : "No users found."}
            </CommandEmpty>
            <CommandGroup>
              {rows.map((u) => {
                const checked = value === u.id;
                const sub = lilyUserSubtitle(u);
                return (
                  <CommandItem
                    key={u.id}
                    value={`${u.id}-${u.username ?? ""}-${u.email ?? ""}`}
                    onSelect={() => {
                      onChange(u.id, u);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn("size-4 shrink-0", checked ? "opacity-100" : "opacity-0")}
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-medium">{lilyUserPrimaryLabel(u)}</span>
                      {sub ? (
                        <span className="truncate text-xs text-muted-foreground">{sub}</span>
                      ) : null}
                      <span className="font-mono text-[11px] text-muted-foreground">
                        id {u.id}
                      </span>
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
