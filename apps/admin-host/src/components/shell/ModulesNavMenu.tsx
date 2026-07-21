import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Button,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui";
import { LayoutGrid } from "lucide-react";
import { readSessionFromCookies } from "@repo/auth-shared";
import {
  buildSidebarNavEntries,
  ModuleId,
  useModuleAuthorization,
  type SidebarNavEntry,
} from "@/modules";

function isPathActive(pathname: string, to: string): boolean {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}

function filterAdminOnlyOrgs(
  entries: SidebarNavEntry[],
  isAdmin: boolean,
): SidebarNavEntry[] {
  if (isAdmin) return entries;
  return entries.filter(
    (entry) =>
      entry.kind === "group" ||
      entry.item.moduleId !== ModuleId.Organizations,
  );
}

/** TopBar modules escape hatch after sidebar removal. */
export function ModulesNavMenu() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { allowedModules, isLoading } = useModuleAuthorization();

  const session = useMemo(() => readSessionFromCookies(), []);
  const isAdmin = session?.user?.role === "admin";

  const { main, lower } = useMemo(() => {
    const built = buildSidebarNavEntries(allowedModules);
    return {
      main: filterAdminOnlyOrgs(built.main, isAdmin),
      lower: filterAdminOnlyOrgs(built.lower, isAdmin),
    };
  }, [allowedModules, isAdmin]);

  const renderEntries = (entries: SidebarNavEntry[]) =>
    entries.map((entry) => {
      if (entry.kind === "group") {
        return (
          <DropdownMenuGroup key={entry.id}>
            <DropdownMenuLabel className="flex items-center gap-2 px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <entry.icon className="size-3.5" aria-hidden />
              {entry.label}
            </DropdownMenuLabel>
            {entry.items.map((item) => {
              const active = isPathActive(pathname, item.to);
              return (
                <DropdownMenuItem
                  key={item.to}
                  onClick={() => navigate(item.to)}
                  className={cn(
                    "cursor-pointer gap-2 rounded-md py-2 pl-3",
                    active && "bg-primary/10 text-primary",
                  )}
                >
                  <item.icon className="size-4 shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuGroup>
        );
      }

      const { item } = entry;
      const active = isPathActive(pathname, item.to);
      return (
        <DropdownMenuItem
          key={item.to}
          onClick={() => navigate(item.to)}
          className={cn(
            "cursor-pointer gap-2 rounded-md py-2",
            active && "bg-primary/10 text-primary",
          )}
        >
          <item.icon className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
        </DropdownMenuItem>
      );
    });

  const empty = !isLoading && main.length === 0 && lower.length === 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-9 gap-1.5 rounded-lg px-2.5 font-medium text-foreground hover:bg-muted"
          aria-label="Open modules menu"
          disabled={isLoading}
        >
          <LayoutGrid className="size-4 shrink-0" aria-hidden />
          <span className="hidden sm:inline">Modules</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        collisionPadding={12}
        className="max-h-[min(28rem,calc(100dvh-4rem))] w-[min(18rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl p-1 shadow-lg"
      >
        {empty ? (
          <p className="px-3 py-4 text-sm text-muted-foreground">
            No modules are assigned to your account.
          </p>
        ) : (
          <>
            <DropdownMenuLabel className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Go to module
            </DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => navigate("/home")}
              className={cn(
                "cursor-pointer gap-2 rounded-md py-2",
                isPathActive(pathname, "/home") && "bg-primary/10 text-primary",
              )}
            >
              Home
            </DropdownMenuItem>
            <DropdownMenuSeparator className="my-1" />
            {renderEntries(main)}
            {lower.length > 0 ? (
              <>
                <DropdownMenuSeparator className="my-1" />
                {renderEntries(lower)}
              </>
            ) : null}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
