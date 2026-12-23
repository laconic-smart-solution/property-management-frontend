import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  cn,
} from "@repo/ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import { useAuthStore } from "@repo/auth-ui";
import { ArrowLeftRight, LogOut, Mail, Shield, UserRound } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { signOutAndRedirect } from "@/lib/auth-actions";

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function UserProfileMenu() {
  const location = useLocation();
  const storeUser = useAuthStore((s) => s.user);
  const sessionUser = readSessionFromCookies()?.user;
  const user = storeUser ?? sessionUser;

  const displayName = user?.name?.trim() || "Signed in user";
  const displayEmail = user?.email?.trim() || "";
  const phone = user?.phoneNumber?.trim();
  const displayRole = user?.roleName?.trim() || null;
  const avatarSrc = user?.avatarUrl || user?.profilePictureUrl || undefined;

  const switchOrgHref = `/select-organization?switch=1&next=${encodeURIComponent(
    `${location.pathname}${location.search}`,
  )}`;

  const triggerLabel =
    displayEmail.trim() !== ""
      ? `${displayName} (${displayEmail})`
      : displayName;

  if (!user) {
    return (
      <div
        className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground shadow-2xs"
        title="Session unavailable"
        aria-hidden
      >
        <UserRound className="size-[18px]" />
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "group relative flex size-9 shrink-0 items-center justify-center rounded-full outline-none transition-all",
            "bg-primary text-primary-foreground shadow-xs",
            "ring-2 ring-transparent ring-offset-2 ring-offset-card",
            "hover:brightness-105 focus-visible:ring-primary",
          )}
          title={triggerLabel}
          aria-label={`Account menu for ${displayName}`}
        >
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt=""
              className="size-full rounded-full object-cover brightness-100 group-hover:brightness-[1.03]"
            />
          ) : (
            <span
              className="flex size-full items-center justify-center rounded-full text-[11px] font-bold uppercase tracking-wide text-primary-foreground"
              aria-hidden
            >
              {initialsFromName(displayName)}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-72 overflow-hidden rounded-xl border-border/80 p-0 shadow-lg"
      >
        <div className="border-b border-border/80 bg-muted/40 px-3 py-3">
          <div className="flex gap-3">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt=""
                className="size-12 shrink-0 rounded-full object-cover ring-2 ring-background shadow-sm"
              />
            ) : (
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-sm ring-2 ring-background">
                {initialsFromName(displayName)}
              </span>
            )}
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="truncate text-sm font-semibold leading-tight text-foreground">
                {displayName}
              </p>
              {displayEmail ? (
                <p className="mt-1 flex items-start gap-1.5 text-xs text-muted-foreground">
                  <Mail className="mt-px size-3.5 shrink-0 opacity-70" aria-hidden />
                  <span className="min-w-0 break-all">{displayEmail}</span>
                </p>
              ) : null}
              {displayRole ? (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                  <Shield className="size-3" aria-hidden />
                  {displayRole}
                </p>
              ) : null}
              {user.id ? (
                <p className="mt-2 text-[11px] text-muted-foreground">
                  ID <span className="font-mono text-foreground/80">{user.id}</span>
                </p>
              ) : null}
            </div>
          </div>
        </div>
        {phone ? (
          <div className="border-b border-border/80 px-3 py-2.5 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Phone</span>
            <p className="mt-1 font-mono text-[13px] text-foreground/90">{phone}</p>
          </div>
        ) : null}
        <div className="p-1">
          <DropdownMenuItem
            asChild
            className="cursor-pointer gap-2 rounded-md py-2 text-[13px] font-medium"
          >
            <Link to={switchOrgHref}>
              <ArrowLeftRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              Switch organization
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            asChild
            className="cursor-pointer gap-2 rounded-md py-2 text-[13px] font-medium"
          >
            <Link to="/profile">
              <UserRound className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              Profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator className="my-1" />
          <DropdownMenuItem
            variant="destructive"
            className="cursor-pointer gap-2 rounded-md py-2 text-[13px] font-medium"
            onSelect={(e) => {
              e.preventDefault();
              signOutAndRedirect();
            }}
          >
            <LogOut className="size-4 shrink-0" aria-hidden />
            Log out
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
