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
import { cn } from "@tenant-management/lib/cn";
import { useLilyUser, useLilyUsersPage } from "@tenant-management/shared/queries/lily-user.query";
import type { LilyUserDto } from "@tenant-management/shared/types/lily-user.types";

function userLabel(user: LilyUserDto): string {
  const full = [user.firstName?.trim(), user.lastName?.trim()].filter(Boolean).join(" ").trim();
  if (full) return full;
  if (user.username?.trim()) return user.username.trim();
  if (user.email?.trim()) return user.email.trim();
  return `User #${user.id}`;
}

function userSubtitle(user: LilyUserDto): string | null {
  const email = user.email?.trim();
  const username = user.username?.trim();
  if (email && username && username !== email) {
    return `${email} · @${username}`;
  }
  return email || (username ? `@${username}` : null);
}

type Props = {
  value: number | null;
  onChange: (userId: number | null, user?: LilyUserDto) => void;
  disabled?: boolean;
};

export function LilyUserCombobox({ value, onChange, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const trimmed = debouncedSearch.trim();

  const usersQuery = useLilyUsersPage(
    {
      pageNumber: 1,
      pageSize: 20,
      sortBy: "username",
      sortOrder: "ASC",
      filter: trimmed
        ? {
            email: trimmed.includes("@") ? trimmed : undefined,
            username: trimmed.includes("@") ? undefined : trimmed,
            firstName: trimmed.includes("@") ? undefined : trimmed,
            lastName: trimmed.includes("@") ? undefined : trimmed,
          }
        : {},
    },
    { enabled: open },
  );

  const selectedUserQuery = useLilyUser(value ?? undefined, {
    enabled: value != null,
  });

  const rows = usersQuery.data?.data ?? [];
  const selectedFromRows = useMemo(
    () => rows.find((row) => row.id === value),
    [rows, value],
  );
  const selected = selectedFromRows ?? selectedUserQuery.data ?? null;

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  return (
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
          <span className="truncate text-left">
            {selected ? userLabel(selected) : "Select linked user account…"}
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
            placeholder="Search by name, @username, or email…"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>
              {usersQuery.isFetching && !usersQuery.data
                ? "Loading users…"
                : "No users found."}
            </CommandEmpty>
            <CommandGroup>
              {rows.map((user) => {
                const checked = value === user.id;
                const sub = userSubtitle(user);
                return (
                  <CommandItem
                    key={user.id}
                    value={`${user.id}-${user.username ?? ""}-${user.email ?? ""}`}
                    onSelect={() => {
                      onChange(user.id, user);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn("size-4 shrink-0", checked ? "opacity-100" : "opacity-0")}
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-medium">{userLabel(user)}</span>
                      {sub ? (
                        <span className="truncate text-xs text-muted-foreground">{sub}</span>
                      ) : null}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
          <div className="border-t border-stone-100 p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 w-full text-xs"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
            >
              Clear selection
            </Button>
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

