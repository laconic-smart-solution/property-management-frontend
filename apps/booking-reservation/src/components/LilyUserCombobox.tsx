import { useDebounce } from "@repo/hooks";
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  cn,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@repo/ui";
import { Check, ChevronsUpDown } from "lucide-react";
import { useEffect, useState } from "react";
import { postLilyUsersPageable } from "../shared/api/lily-users-api";
import { lilyUserSearchFilter } from "../shared/lib/lily-user-search-filter";
import type { LilyUserDto } from "../shared/types/lily-user.types";

const PAGE_SIZE = 20;

function primaryLabel(u: LilyUserDto): string {
  const full = [u.firstName?.trim(), u.lastName?.trim()].filter(Boolean).join(" ").trim();
  if (full) return full;
  if (u.username?.trim()) return u.username.trim();
  if (u.email?.trim()) return u.email.trim();
  return `User #${u.id}`;
}

function subtitle(u: LilyUserDto): string | null {
  const email = u.email?.trim();
  const un = u.username?.trim();
  const bits: string[] = [];
  if (email) bits.push(email);
  if (un && un !== email) bits.push(`@${un}`);
  return bits.length > 0 ? bits.join(" · ") : null;
}

export type LilyUserComboboxProps = {
  value: LilyUserDto | null;
  onChange: (user: LilyUserDto | null) => void;
  disabled?: boolean;
  invalid?: boolean;
};

export function LilyUserCombobox({ value, onChange, disabled, invalid }: LilyUserComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 320);
  const [items, setItems] = useState<LilyUserDto[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPage(1);
    setItems([]);
  }, [open, debouncedSearch]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    void postLilyUsersPageable({
      pageNumber: page,
      pageSize: PAGE_SIZE,
      sortBy: "username",
      sortOrder: "ASC",
      filter: lilyUserSearchFilter(debouncedSearch),
    })
      .then((r) => {
        if (cancelled) return;
        if (page === 1) {
          setItems(r.items);
        } else {
          setItems((prev) => [...prev, ...r.items]);
        }
        const meta = r.meta;
        const totalPages = meta?.totalPages;
        if (totalPages != null) {
          setHasMore(page < totalPages);
        } else {
          setHasMore(r.items.length >= PAGE_SIZE);
        }
      })
      .catch(() => {
        if (!cancelled) {
          if (page === 1) setItems([]);
          setHasMore(false);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, debouncedSearch, page]);

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const label = value != null ? primaryLabel(value) : null;

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={(o) => !disabled && setOpen(o)}>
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
            <span className="truncate text-left">{label ?? "Select customer…"}</span>
            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Search by @username or email…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>
                {loading && page === 1 ? "Loading…" : "No users found."}
              </CommandEmpty>
              <CommandGroup>
                {items.map((u) => {
                  const checked = value?.id === u.id;
                  const sub = subtitle(u);
                  return (
                    <CommandItem
                      key={u.id}
                      value={`${u.id}-${u.username ?? ""}-${u.email ?? ""}`}
                      onSelect={() => {
                        onChange(u);
                        setOpen(false);
                      }}
                    >
                      <Check className={cn("size-4 shrink-0", checked ? "opacity-100" : "opacity-0")} />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate font-medium">{primaryLabel(u)}</span>
                        {sub ? (
                          <span className="truncate text-xs text-muted-foreground">{sub}</span>
                        ) : null}
                        <span className="font-mono text-[11px] text-muted-foreground">id {u.id}</span>
                      </span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
              {hasMore ? (
                <div className="border-t border-stone-100 p-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 w-full text-xs"
                    disabled={loading}
                    onClick={() => void setPage((p) => p + 1)}
                  >
                    {loading && page > 1 ? "Loading…" : "View more"}
                  </Button>
                </div>
              ) : null}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value && !disabled ? (
        <Button type="button" variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => onChange(null)}>
          Clear customer
        </Button>
      ) : null}
    </div>
  );
}
