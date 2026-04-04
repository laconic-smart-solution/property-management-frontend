import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui";
import { ChevronDown } from "lucide-react";

export function UserMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-md border border-stone-200 bg-white px-2 py-1.5 text-sm font-medium text-stone-700 shadow-sm hover:bg-stone-50"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-200 text-xs font-semibold text-stone-700">
            AD
          </span>
          <span className="hidden sm:inline">Admin User</span>
          <ChevronDown className="size-4 text-stone-400" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-[180px]" sideOffset={6} align="end">
        <DropdownMenuItem>Profile</DropdownMenuItem>
        <DropdownMenuItem>Settings</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">Logout</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
