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
import { cn } from "@service-offer/lib/cn";
import { useLilyUsersInfiniteSearch } from "@service-offer/shared/queries/lily-users.query";
import type { LilyUserDto } from "@service-offer/shared/types/lily-user.types";

function lilyUserPrimaryLabel(u: LilyUserDto): string {
  const full = [u.firstName?.trim(), u.lastName?.trim()].filter(Boolean).join(" ").trim();
  if (full) return full;
  const uName = u.username?.trim();
  if (uName) return uName;
  const em = u.email?.trim();
  if (em) return em;
  return `User #${u.id}`;
}

function lilyUserSubtitle(u: LilyUserDto): string | null {
  const email = u.email?.trim();
  const un = u.username?.trim();
  const bits: string[] = [];
  if (email) bits.push(email);
  if (un && un !== email) bits.push(`@${un}`);
  if (bits.length === 0) return null;
  return bits.join(" · ");
}

type Props = {
  value: number | null;
  onChange: (userId: number, user?: LilyUserDto) => void;
  disabled?: boolean;
  /** When true, allows rendering before id is loaded (shows placeholder). */
  invalid?: boolean;
};

export function LilyUserCombobox({ value, onChange, disabled, invalid }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 320);

  const infinite = useLilyUsersInfiniteSearch(debouncedSearch, {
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
      ? lilyUserPrimaryLabel(selectedRow)
      : value != null && value > 0
        ? `User #${value}`
        : null;

  return (
    <Popover modal={true} open={open} onOpenChange={setOpen}>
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
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] p-0"
        align="start"
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search by name, @username, or email…"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList
            className="max-h-60 overflow-y-auto overscroll-contain touch-pan-y"
            onWheel={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
          >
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
