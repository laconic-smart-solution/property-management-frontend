import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link, useLocation } from "react-router-dom";
import {
  Bell,
  CalendarDays,
  ChevronDown,
  LayoutDashboard,
  Menu,
  MessageSquare,
  HandCoins,
  Receipt,
  Search,
  ShoppingBag,
  User,
  Wrench,
  X,
} from "lucide-react";
import {
  Button,
  Drawer,
  DrawerClose,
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
  navigationMenuTriggerStyle,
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

const BRAND_NAME = "Customer portal";
const BRAND_INITIALS = "CP";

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

function orgPathSegment(pathname: string): string | undefined {
  return pathname.split("/").filter(Boolean)[1];
}

function MegaLink({
  to,
  title,
  description,
}: {
  to: string;
  title: string;
  description: string;
}) {
  return (
    <DropdownMenuItem asChild className="h-auto min-w-0 flex-col items-stretch gap-1 p-3">
      <Link to={to} className="select-none no-underline">
        <div className="text-sm font-medium leading-snug text-foreground">{title}</div>
        <p className="mt-1 line-clamp-2 whitespace-normal text-sm font-normal leading-snug text-muted-foreground">
          {description}
        </p>
      </Link>
    </DropdownMenuItem>
  );
}

/** Short grace period so the pointer can cross the gap between trigger and menu. */
const NAV_DROPDOWN_CLOSE_DELAY_MS = 150;

function NavDropdown({
  label,
  contentClassName,
  children,
}: {
  label: string;
  contentClassName?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const cancelClose = () => {
    clearTimeout(closeTimer.current);
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), NAV_DROPDOWN_CLOSE_DELAY_MS);
  };

  useEffect(() => cancelClose, []);

  return (
    <div onPointerEnter={() => { cancelClose(); setOpen(true); }} onPointerLeave={scheduleClose}>
      <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenuTrigger
          className={cn(navigationMenuTriggerStyle(), "group gap-1")}
        >
          {label}
          <ChevronDown
            className="relative top-px size-3 transition duration-200 group-data-[state=open]:rotate-180"
            aria-hidden
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          sideOffset={4}
          className={cn("p-2", contentClassName)}
          onPointerEnter={cancelClose}
          onPointerLeave={scheduleClose}
        >
          {children}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function navLinkActive(pathname: string, to: string): boolean {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}

/** Public marketing links when the visitor is not signed in. */
function MarketingNavMenus() {
  const { pathname } = useLocation();

  const items = [
    { to: appHref(""), label: "Home" },
    { to: appHref("explore/units"), label: "Spaces" },
    { to: appHref("about"), label: "About" },
    { to: appHref("contact"), label: "Contact" },
  ];

  return (
    <nav className="hidden min-w-0 flex-1 items-center justify-start gap-1 lg:flex">
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          className={cn(
            navigationMenuTriggerStyle(),
            navLinkActive(pathname, item.to) &&
              " text-accent-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
function PrimaryNavMenus() {
  const { pathname } = useLocation();
  const segment = orgPathSegment(pathname);
  const dashboardActive = segment === "dashboard";

  return (
    <nav className="hidden min-w-0 flex-1 items-center justify-start gap-1 lg:flex">
      <Link
        to={appHref("dashboard")}
        className={cn(
          navigationMenuTriggerStyle(),
          dashboardActive && "bg-accent/70 text-accent-foreground",
        )}
      >
        Dashboard
      </Link>

      <NavDropdown label="Spaces" contentClassName="w-[min(100vw-2rem,32rem)]">
        <div className="grid gap-1 sm:grid-cols-2">
          <MegaLink
            to={appHref("explore/units")}
            title="Browse spaces"
            description="All units in one place, or drill in by project, building, or floor."
          />
          <MegaLink
            to={appHref("bookings/new")}
            title="Book multiple spaces"
            description="Reserve several rooms or desks across one or more days in one checkout."
          />
          <MegaLink
            to={appHref("bookings")}
            title="My bookings"
            description="Upcoming and past reservations, modify or cancel when allowed."
          />
        </div>
      </NavDropdown>

      <NavDropdown label="Service" contentClassName="w-[min(100vw-2rem,30rem)]">
        <div className="grid gap-1 sm:grid-cols-2">
          <MegaLink
            to={appHref("leases")}
            title="Leases & maintenance"
            description="View your leases and submit maintenance requests tied to each lease."
          />
          <MegaLink
            to={appHref("invoices")}
            title="Invoices"
            description="Tax invoices across bookings and maintenance — pay online when unpaid."
          />
          <MegaLink
            to={appHref("holding-deposits")}
            title="Holding deposits"
            description="Unit hold agreements — view status and request extensions before expiry."
          />
        </div>
      </NavDropdown>

      <NavDropdown label="Connect" contentClassName="w-[min(100vw-2rem,28rem)]">
        <div className="grid gap-1 sm:grid-cols-2">
          <MegaLink
            to={appHref("messages")}
            title="Messages"
            description="Chat with property managers and front desk."
          />
          <MegaLink
            to={appHref("notifications")}
            title="Notifications"
            description="Booking, payments, maintenance, and announcement alerts."
          />
        </div>
      </NavDropdown>

      <NavDropdown label="Account" contentClassName="w-[min(100vw-2rem,30rem)]">
        <div className="grid gap-1 sm:grid-cols-2">
          <MegaLink
            to={appHref("profile")}
            title="Profile & preferences"
            description="Your profile, documents, and notification settings."
          />
          <MegaLink
            to={appHref("profile/documents")}
            title="Documents"
            description="View uploaded identification, contracts, and documents."
          />
          <MegaLink
            to={appHref("leases")}
            title="Leases"
            description="Active leases, terms, and maintenance requests per lease."
          />
        </div>
      </NavDropdown>
    </nav>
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
  const home = appHref("");
  /** Public marketing shell only — no app routes until signed in. */
  const marketingLinks = [
    { to: home, label: "Home" },
    { to: appHref("explore/units"), label: "Browse spaces" },
    { to: appHref("about"), label: "About" },
    { to: appHref("contact"), label: "Contact" },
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
    { to: appHref("dashboard"), label: "Dashboard", icon: LayoutDashboard },
    { to: appHref("explore/units"), label: "Spaces", icon: Search },
    { to: appHref("bookings/new"), label: "Book multiple", icon: ShoppingBag },
    { to: appHref("bookings"), label: "Bookings", icon: CalendarDays },
    { to: appHref("leases"), label: "Leases", icon: Wrench },
    { to: appHref("invoices"), label: "Invoices", icon: Receipt },
    {
      to: appHref("holding-deposits"),
      label: "Holding deposits",
      icon: HandCoins,
    },
    { to: appHref("messages"), label: "Messages", icon: MessageSquare },
    { to: appHref("notifications"), label: "Notifications", icon: Bell },
    { to: appHref("profile"), label: "Account", icon: User },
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
        <DrawerHeader className="flex flex-row items-center justify-between gap-3 text-left">
          <DrawerTitle>Menu</DrawerTitle>
          <DrawerClose asChild>
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0"
              aria-label="Close menu"
            >
              <X className="size-5" />
            </Button>
          </DrawerClose>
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
  const brandName = BRAND_NAME;
  const brandInitials = BRAND_INITIALS;
  const location = useLocation();
  const pathname = location.pathname;
  const isAppShell = isCustomerAppShellPath(pathname);
  const session = useAuthSession();
  const signedIn = Boolean(
    session?.accessToken && session.user?.role === "customer",
  );
  const returnAfterAuth = buildCustomerReturnUrl(`${pathname}${location.search}`);
  const signInHref = customerSignInUrl(returnAfterAuth);
  const signUpHref = customerSignUpUrl(
    buildCustomerReturnUrl(appHref("dashboard")),
  );

  const logoTo = isAppShell ? appHref("dashboard") : appHref("");

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="flex h-16 w-full items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Logo to={logoTo} brandName={brandName} initials={brandInitials} />

        {signedIn ? <PrimaryNavMenus /> : <MarketingNavMenus />}

        <div className="ml-auto flex items-center gap-2">
          {signedIn ? (
            <>
              <Button
                variant="outline"
                size="icon"
                className="relative"
                asChild
              >
                <Link to={appHref("bookings/new")} aria-label="Book multiple spaces">
                  <ShoppingBag className="size-5" />
                </Link>
              </Button>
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
                    <Link to={appHref("profile")}>Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={appHref("leases")}>Leases</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={appHref("invoices")}>Invoices</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={appHref("profile/documents")}>Documents</Link>
                  </DropdownMenuItem>
                  {isAppShell ? (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link to={appHref("")}>Marketing site</Link>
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
            <div className="flex items-center gap-2">
              <Button size="sm" className="text-white sm:hidden" asChild>
                <Link to={signInHref}>Sign in</Link>
              </Button>
              <Button variant="outline" className="hidden sm:inline-flex" asChild>
                <Link to={signInHref}>Sign in</Link>
              </Button>
              <Button className="hidden text-white sm:inline-flex" asChild>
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
    </header>
  );
}
