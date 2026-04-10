import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Bell,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Search,
  User,
  Wrench,
} from "lucide-react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
  signOutAndRedirect,
} from "@customer-app/shared/lib/auth-actions";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { MOCK_UNREAD_NOTIFICATIONS } from "@customer-app/shared/mock";

type SiteHeaderProps = {
  variant: "marketing" | "app";
};

function Logo({ to }: { to: string }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-2 font-bold tracking-tight text-foreground"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-sm text-primary">
        PM
      </span>
      <span className="hidden sm:inline">PropManager</span>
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

function AppNavMenus() {
  return (
    <NavigationMenu className="hidden max-w-none flex-1 justify-start lg:flex">
      <NavigationMenuList className="flex-wrap">
        <NavigationMenuItem>
          <NavigationMenuTrigger>Spaces</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid gap-2 p-4 md:w-[520px] md:grid-cols-2">
              <li>
                <MegaLink
                  to="/explore/floors"
                  title="Floors & units"
                  description="Select a floor first, then book units via floor plan view or list view."
                />
              </li>
              <li>
                <MegaLink
                  to="/explore"
                  title="Explore & book"
                  description="Browse available units, see capacity, and start a reservation."
                />
              </li>
              <li>
                <MegaLink
                  to="/bookings"
                  title="My bookings"
                  description="Upcoming and past reservations, modify or cancel when allowed."
                />
              </li>
              <li>
                <MegaLink
                  to="/bookings"
                  title="Booking calendar"
                  description="Calendar view of your reservations (coming soon)."
                />
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>

        <NavigationMenuItem>
          <NavigationMenuTrigger>Billing</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid gap-2 p-4 md:w-[480px] md:grid-cols-2">
              <li>
                <MegaLink
                  to="/billing"
                  title="Invoices & balance"
                  description="Automated billing, unpaid and paid invoices, next due dates."
                />
              </li>
              <li>
                <MegaLink
                  to="/billing/history"
                  title="Payment history"
                  description="Chronological payments and receipts."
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
                  to="/maintenance"
                  title="Requests & tracking"
                  description="Submit maintenance requests and follow technician progress."
                />
              </li>
              <li>
                <MegaLink
                  to="/maintenance/new"
                  title="New request"
                  description="Report an issue with location and photos."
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
                  to="/messages"
                  title="Messages"
                  description="Chat with property managers and front desk."
                />
              </li>
              <li>
                <MegaLink
                  to="/notifications"
                  title="Notifications"
                  description="Booking, billing, maintenance, and announcement alerts."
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
                  to="/profile"
                  title="Profile & preferences"
                  description="Your profile, documents, payment methods, and notification settings."
                />
              </li>
              <li>
                <MegaLink
                  to="/profile/lease"
                  title="Lease"
                  description="Active lease terms, renewal, and attached documents."
                />
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

function MarketingNavMenus() {
  return (
    <NavigationMenu className="hidden max-w-none flex-1 justify-center xl:flex">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Platform</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid gap-2 p-4 md:w-[600px] md:grid-cols-2 lg:w-[720px]">
              <li>
                <MegaLink
                  to="/bookings"
                  title="Booking & reservations"
                  description="Availability, reservations, calendar, changes, and history — aligned with platform module 2."
                />
              </li>
              <li>
                <MegaLink
                  to="/billing"
                  title="Billing & payments"
                  description="Invoices, balances, digital payments, and records — module 4."
                />
              </li>
              <li>
                <MegaLink
                  to="/maintenance"
                  title="Maintenance & service"
                  description="Requests, work orders, scheduling, and completion tracking — module 5."
                />
              </li>
              <li>
                <MegaLink
                  to="/messages"
                  title="Communication"
                  description="Messaging, notifications, and announcements — module 6."
                />
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink asChild>
            <Link
              to="#features"
              className="inline-flex h-9 items-center rounded-md px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
            >
              Features
            </Link>
          </NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink asChild>
            <Link
              to="#pricing"
              className="inline-flex h-9 items-center rounded-md px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
            >
              Pricing
            </Link>
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

function MobileDrawer({ variant }: { variant: SiteHeaderProps["variant"] }) {
  const [open, setOpen] = useState(false);
  const signInHref = customerSignInUrl(buildCustomerReturnUrl("/dashboard"));
  const links =
    variant === "marketing"
      ? [
          { to: "/#features", label: "Features" },
          { to: "/#pricing", label: "Pricing" },
          { to: signInHref, label: "Sign in" },
          { to: "/dashboard", label: "Open app" },
        ]
      : [
          { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
          { to: "/explore/floors", label: "Floors", icon: Search },
          { to: "/explore", label: "Explore spaces", icon: Search },
          { to: "/bookings", label: "Bookings", icon: CalendarDays },
          { to: "/billing", label: "Billing", icon: CreditCard },
          { to: "/maintenance", label: "Maintenance", icon: Wrench },
          { to: "/messages", label: "Messages", icon: MessageSquare },
          { to: "/notifications", label: "Notifications", icon: Bell },
          { to: "/profile", label: "Account", icon: User },
        ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="left-0 top-0 flex h-full max-h-screen w-[min(100%,380px)] translate-x-0 translate-y-0 flex-col gap-0 overflow-y-auto rounded-none border-r p-0 sm:left-auto sm:top-auto sm:max-h-[90vh] sm:rounded-lg">
        <DialogHeader className="border-b px-4 py-3 text-left">
          <DialogTitle>Menu</DialogTitle>
        </DialogHeader>
        <nav className="flex flex-col p-2">
          {links.map((item) => (
            <Link
              key={`${item.label}-${item.to}`}
              to={item.to}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium hover:bg-accent"
            >
              {"icon" in item && item.icon ? (
                <item.icon className="size-4 text-muted-foreground" />
              ) : null}
              {item.label}
            </Link>
          ))}
          {variant === "app" ? (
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
      </DialogContent>
    </Dialog>
  );
}

export function SiteHeader({ variant }: SiteHeaderProps) {
  const location = useLocation();
  const onLanding = location.pathname === "/";
  const session = useAuthSession();
  const signInHref = customerSignInUrl(
    buildCustomerReturnUrl(`${location.pathname}${location.search}`),
  );

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Logo to={variant === "marketing" ? "/" : "/dashboard"} />

        {variant === "marketing" ? <MarketingNavMenus /> : <AppNavMenus />}

        <div className="ml-auto flex items-center gap-2">
          {variant === "app" ? (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="hidden sm:inline-flex"
                asChild
              >
                <Link to="/notifications" aria-label="Notifications">
                  <span className="relative">
                    <Bell className="size-5" />
                    {MOCK_UNREAD_NOTIFICATIONS > 0 ? (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-0.5 text-[10px] font-bold text-destructive-foreground">
                        {MOCK_UNREAD_NOTIFICATIONS > 9
                          ? "9+"
                          : MOCK_UNREAD_NOTIFICATIONS}
                      </span>
                    ) : null}
                  </span>
                </Link>
              </Button>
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
                    <Link to="/profile">Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/profile/lease">Lease</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/profile/documents">Documents</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/">Marketing site</Link>
                  </DropdownMenuItem>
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
              {!session ? (
                <Button variant="outline" asChild>
                  <Link to={signInHref}>Sign in</Link>
                </Button>
              ) : null}
              <Button asChild>
                <Link to="/dashboard">Open app</Link>
              </Button>
            </div>
          )}

          <MobileDrawer variant={variant} />
        </div>
      </div>
      {variant === "marketing" && onLanding ? (
        <div className="flex items-center justify-center gap-2 border-t border-border/60 px-4 py-2 sm:hidden">
          <Button size="sm" asChild>
            <Link to="/dashboard">Open app</Link>
          </Button>
        </div>
      ) : null}
    </header>
  );
}
