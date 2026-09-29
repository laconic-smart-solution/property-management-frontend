import { useState, type ComponentType } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Bell,
  CalendarDays,
  LayoutDashboard,
  Menu,
  MessageSquare,
  HandCoins,
  Receipt,
  Search,
  User,
  Wrench,
} from "lucide-react";
import {
  Button,
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  cn,
} from "@repo/ui";
import {
  buildCustomerReturnUrl,
  customerSignInUrl,
  customerSignUpUrl,
  signOutAndRedirect,
} from "@customer-app/shared/lib/auth-actions";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { CustomerThemeMenu } from "@customer-app/features/shell/components/CustomerThemeMenu";
import { NotificationPopover } from "@customer-app/features/notifications/components/NotificationPopover";
import { isCustomerAppShellPath } from "@customer-app/features/shell/lib/customer-app-shell-path";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
import {
  customerOrganizationDisplayName,
  customerOrganizationInitials,
} from "@customer-app/shared/lib/customer-org-brand";

function Logo({
  to,
  brandName,
  initials,
}: {
  to: string;
  brandName: string;
  initials: string;
}) {
  return (
    <Link
      to={to}
      className="flex min-w-0 max-w-[min(100%,14rem)] items-center gap-2 font-bold tracking-tight text-foreground"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-xs text-primary">
        {initials}
      </span>
      <span className="hidden truncate sm:inline">{brandName}</span>
    </Link>
  );
}

function MegaLink({
  to,
  title,
  description,
  className,
}: {
  to: string;
  title: string;
  description: string;
  className?: string;
}) {
  return (
    <NavigationMenuLink asChild>
      <Link
        to={to}
        className={cn(
          "block select-none space-y-1 rounded-lg p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground",
          className,
        )}
      >
        <div className="text-sm font-medium leading-none">{title}</div>
        <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
          {description}
        </p>
      </Link>
    </NavigationMenuLink>
  );
}

/** Signed-in navigation (Spaces · Service · Connect · Account). Hidden for anonymous users — only browse units, landing, and unit detail are public. */
function PrimaryNavMenus() {
  const { orgHref } = useCustomerOrganization();
  return (
    <NavigationMenu className="hidden max-w-none flex-1 justify-start lg:flex">
      <NavigationMenuList className="flex-wrap">
        <NavigationMenuItem>
          <NavigationMenuTrigger>Spaces</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid gap-2 p-4 md:w-[520px] md:grid-cols-2">
              <li>
                <MegaLink
                  to={orgHref("explore/units")}
                  title="Browse spaces"
                  description="All units in one place, or drill in by project, building, or floor."
                />
              </li>
              <li>
                <MegaLink
                  to={orgHref("bookings")}
                  title="My bookings"
                  description="Upcoming and past reservations, modify or cancel when allowed."
                />
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>

        <NavigationMenuItem>
          <NavigationMenuTrigger>Service</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid gap-2 p-4 md:w-[480px] md:grid-cols-2">
              <li>
                <MegaLink
                  to={orgHref("leases")}
                  title="Leases & maintenance"
                  description="View your leases and submit maintenance requests tied to each lease."
                />
              </li>
              <li>
                <MegaLink
                  to={orgHref("invoices")}
                  title="Invoices"
                  description="Tax invoices across bookings and maintenance — pay online when unpaid."
                />
              </li>
              <li>
                <MegaLink
                  to={orgHref("holding-deposits")}
                  title="Holding deposits"
                  description="Unit hold agreements — view status and request extensions before expiry."
                />
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>

        <NavigationMenuItem>
          <NavigationMenuTrigger>Connect</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid gap-2 p-4 md:w-[440px] md:grid-cols-2">
              <li>
                <MegaLink
                  to={orgHref("messages")}
                  title="Messages"
                  description="Chat with property managers and front desk."
                />
              </li>
              <li>
                <MegaLink
                  to={orgHref("notifications")}
                  title="Notifications"
                  description="Booking, payments, maintenance, and announcement alerts."
                />
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>

        <NavigationMenuItem>
          <NavigationMenuTrigger>Account</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid gap-2 p-4 md:w-[480px] md:grid-cols-2">
              <li>
                <MegaLink
                  to={orgHref("profile")}
                  title="Profile & preferences"
                  description="Your profile, documents, and notification settings."
                />
              </li>
              <li>
                <MegaLink
                  to={orgHref("profile/documents")}
                  title="Documents"
                  description="View uploaded identification, contracts, and documents."
                />
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

function MobileDrawer({
  signedIn,
  signInHref,
  signUpHref,
}: {
  signedIn: boolean;
  /** Same auth URLs as desktop (includes return path). */
  signInHref: string;
  signUpHref: string;
}) {
  const [open, setOpen] = useState(false);
  const { orgHref } = useCustomerOrganization();
  const home = orgHref("");
  /** Public marketing shell only — no app routes until signed in. */
  const marketingLinks = [
    { to: orgHref("explore/units"), label: "Browse spaces" },
    { to: home, label: "Home" },
    { to: `${home}#spaces`, label: "Featured" },
    { to: `${home}#features`, label: "Features" },
    { to: signInHref, label: "Sign in" },
    { to: signUpHref, label: "Get started" },
  ];
  type MobileLink =
    | { to: string; label: string }
    | {
        to: string;
        label: string;
        icon: ComponentType<{ className?: string }>;
      };
  const appLinks: MobileLink[] = [
    { to: orgHref("dashboard"), label: "Dashboard", icon: LayoutDashboard },
    { to: orgHref("explore/units"), label: "Spaces", icon: Search },
    { to: orgHref("bookings"), label: "Bookings", icon: CalendarDays },
    { to: orgHref("leases"), label: "Leases", icon: Wrench },
    { to: orgHref("invoices"), label: "Invoices", icon: Receipt },
    {
      to: orgHref("holding-deposits"),
      label: "Holding deposits",
      icon: HandCoins,
    },
    { to: orgHref("messages"), label: "Messages", icon: MessageSquare },
    { to: orgHref("notifications"), label: "Notifications", icon: Bell },
    { to: orgHref("profile"), label: "Account", icon: User },
  ];
  const links: MobileLink[] = signedIn ? appLinks : marketingLinks;

  return (
    <Drawer open={open} onOpenChange={setOpen} direction="right">
      <DrawerTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </Button>
      </DrawerTrigger>
      <DrawerContent className="max-w-[min(100%,380px)] gap-0 border-l p-0 data-[vaul-drawer-direction=right]:h-full">
        <DrawerHeader className="text-left">
          <DrawerTitle>Menu</DrawerTitle>
        </DrawerHeader>
        <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto p-2 pb-6">
          {links.map((item) => (
            <Link
              key={`${item.label}-${item.to}`}
              to={item.to}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium hover:bg-accent"
            >
              {"icon" in item ? (
                <item.icon className="size-4 text-muted-foreground" />
              ) : null}
              {item.label}
            </Link>
          ))}
          {signedIn ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                signOutAndRedirect();
              }}
              className="mt-2 rounded-lg px-3 py-3 text-left text-sm font-medium text-destructive hover:bg-destructive/10"
            >
              Sign out
            </button>
          ) : null}
        </nav>
      </DrawerContent>
    </Drawer>
  );
}

export function SiteHeader() {
  const { orgHref, organization, organizationCode } = useCustomerOrganization();
  const brandName = customerOrganizationDisplayName(
    organization,
    organizationCode,
  );
  const brandInitials = customerOrganizationInitials(brandName);
  const location = useLocation();
  const pathname = location.pathname;
  const isAppShell = isCustomerAppShellPath(pathname);
  const onLanding = pathname.split("/").filter(Boolean).length === 1;
  const session = useAuthSession();
  const signedIn = Boolean(
    session?.accessToken && session.user?.role === "customer",
  );
  const returnAfterAuth = buildCustomerReturnUrl(`${pathname}${location.search}`);
  const signInHref = customerSignInUrl(returnAfterAuth);
  const signUpHref = customerSignUpUrl(
    buildCustomerReturnUrl(orgHref("dashboard")),
  );

  const logoTo = isAppShell ? orgHref("dashboard") : orgHref("");

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Logo to={logoTo} brandName={brandName} initials={brandInitials} />

        {signedIn ? <PrimaryNavMenus /> : null}

        <div className="ml-auto flex items-center gap-2">
          {signedIn ? (
            <>
              <NotificationPopover />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="Account">
                    <User className="size-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel>
                    {session?.user.name ?? "Account"}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to={orgHref("profile")}>Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={orgHref("leases")}>Leases</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={orgHref("invoices")}>Invoices</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={orgHref("profile/documents")}>Documents</Link>
                  </DropdownMenuItem>
                  {isAppShell ? (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link to={orgHref("")}>Marketing site</Link>
                      </DropdownMenuItem>
                    </>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => signOutAndRedirect()}
                  >
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="outline" asChild>
                <Link to={signInHref}>Sign in</Link>
              </Button>
              <Button asChild>
                <Link to={signUpHref}>Get started</Link>
              </Button>
            </div>
          )}

          <CustomerThemeMenu />

          <MobileDrawer
            signedIn={signedIn}
            signInHref={signInHref}
            signUpHref={signUpHref}
          />
        </div>
      </div>
      {!isAppShell && onLanding ? (
        <div className="flex items-center justify-center gap-2 border-t border-border/60 px-4 py-2 sm:hidden">
          {signedIn ? (
            <Button size="sm" asChild>
              <Link to={orgHref("dashboard")}>Get started</Link>
            </Button>
          ) : (
            <Button size="sm" asChild>
              <Link to={signInHref}>Sign in</Link>
            </Button>
          )}
        </div>
      ) : null}
    </header>
  );
}
