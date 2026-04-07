import { useMemo } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import { ChevronDown } from "lucide-react";
import { signOutAndRedirect } from "@/lib/auth-actions";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function UserMenu() {
  const session = useMemo(() => readSessionFromCookies(), []);
  const label = session?.user.name ?? "Admin";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-md border border-stone-200 bg-white px-2 py-1.5 text-sm font-medium text-stone-700 shadow-sm hover:bg-stone-50"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-200 text-xs font-semibold text-stone-700">
            {initials(label)}
          </span>
          <span className="hidden sm:inline">{label}</span>
          <ChevronDown className="size-4 text-stone-400" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-[180px]" sideOffset={6} align="end">
        <DropdownMenuItem>Profile</DropdownMenuItem>
        <DropdownMenuItem>Settings</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => signOutAndRedirect()}
        >
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
