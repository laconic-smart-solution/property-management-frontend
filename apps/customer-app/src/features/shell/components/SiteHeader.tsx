import { spacesHubHref } from "@customer-app/features/spaces/lib/spaces-hub";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, Menu, MessageSquare, Monitor, Moon, Sun, X } from "lucide-react";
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
import { BRAND_INITIALS, BRAND_NAME } from "@customer-app/config/brand";
import { appHref } from "@customer-app/shared/lib/app-href";
import {
  buildCustomerReturnUrl,
  customerSignInUrl,
  customerSignUpUrl,
  signOutAndRedirect,
} from "@customer-app/shared/lib/auth-actions";
import { toCustomerUserView } from "@customer-app/shared/lib/customer-user";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import {
  useCustomerTheme,
  type CustomerThemePreference,
} from "@customer-app/shared/providers/CustomerThemeProvider";
import { CustomerThemeMenu } from "@customer-app/features/shell/components/CustomerThemeMenu";
import { CountBadge } from "@customer-app/features/shell/components/CountBadge";
import { NotificationPopover } from "@customer-app/features/notifications/components/NotificationPopover";
import { useCustomerNavBadges } from "@customer-app/features/shell/hooks/useCustomerNavBadges";
import {
  MEMBER_NAV,
  isMemberNavActive,
  pathMatchesPrefix,
} from "@customer-app/features/shell/lib/customer-nav";

function Logo({ to }: { to: string }) {
  return (
    <Link
      to={to}
      className="flex min-w-0 max-w-[min(100%,14rem)] items-center gap-2 font-bold tracking-tight text-foreground"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-xs text-primary-foreground">
        {BRAND_INITIALS}
      </span>
      <span className="hidden truncate sm:inline">{BRAND_NAME}</span>
    </Link>
  );
}

/** Public marketing links when the visitor is not signed in. */
const PUBLIC_NAV = [
  { to: appHref("explore/units"), label: "Explore spaces", match: "/explore" },
  { to: appHref("explore/floor-plan"), label: "Floor plans", match: "/explore/floor-plan" },
  { to: appHref("about"), label: "About", match: "/about" },
  { to: appHref("contact"), label: "Contact", match: "/contact" },
];

function PublicNav() {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Main"
      className="hidden min-w-0 flex-1 items-center justify-start gap-1 lg:flex"
    >
      {PUBLIC_NAV.map((item) => {
        // "Explore spaces" should not stay active on the floor-plan page (it has its own link).
        const active =
          item.match === "/explore"
            ? pathMatchesPrefix(pathname, "/explore") &&
              !pathMatchesPrefix(pathname, "/explore/floor-plan")
            : pathMatchesPrefix(pathname, item.match);
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              navigationMenuTriggerStyle(),
              active && "bg-accent text-accent-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Flat 5-item navigation for signed-in customers (desktop). Mobile uses the bottom tab bar. */
function MemberNav({ unpaidInvoices }: { unpaidInvoices: number }) {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Main"
      className="hidden min-w-0 flex-1 items-center justify-start gap-1 lg:flex"
    >
      {MEMBER_NAV.map((item) => {
        const active = isMemberNavActive(pathname, item);
        return (
          <Link
            key={item.key}
            to={item.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              navigationMenuTriggerStyle(),
              "gap-2",
              active && "bg-accent text-accent-foreground",
            )}
          >
            {item.label}
            {item.key === "billing" ? (
              <CountBadge count={unpaidInvoices} tone="brass" />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

const THEME_OPTIONS: Array<{
  value: CustomerThemePreference;
  label: string;
  icon: typeof Sun;
}> = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

function AccountMenu() {
  const session = useAuthSession();
  const user = toCustomerUserView(session);
  const { preference, setPreference } = useCustomerTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Account menu"
          className="size-9 rounded-full bg-accent text-xs font-semibold text-accent-foreground hover:bg-accent/80"
        >
          {user.initials}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="space-y-0.5">
          <p className="truncate text-sm font-semibold text-foreground">{user.fullName}</p>
          {user.email !== "—" && user.email !== user.fullName ? (
            <p className="truncate text-xs font-normal text-muted-foreground">{user.email}</p>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to={appHref("profile")}>Profile</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={appHref("profile") + "?tab=documents"}>Documents</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={appHref("profile") + "?tab=notifications"}>Notification settings</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={spacesHubHref("holds")}>Holding deposits</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          Appearance
        </DropdownMenuLabel>
        {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
          <DropdownMenuItem
            key={value}
            onSelect={() => setPreference(value)}
            className="gap-2"
          >
            <Icon className="size-4 text-muted-foreground" />
            {label}
            {preference === value ? <Check className="ml-auto size-4 text-primary" /> : null}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          {/* `stay` keeps signed-in users on the public landing page instead of bouncing to the dashboard. */}
          <Link to={appHref("")} state={{ stay: true }}>
            Public website
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => signOutAndRedirect()}>
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MemberActions({ unreadMessages }: { unreadMessages: number }) {
  const { pathname } = useLocation();
  const messagesActive = pathMatchesPrefix(pathname, "/messages");
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        asChild
        className={cn("relative hidden sm:inline-flex", messagesActive && "bg-accent text-accent-foreground")}
      >
        <Link to={appHref("messages")} aria-label="Messages">
          <MessageSquare className="size-5" />
          <CountBadge count={unreadMessages} className="absolute -right-0.5 -top-0.5" />
        </Link>
      </Button>
      <NotificationPopover />
      <AccountMenu />
    </>
  );
}

/** Public-visitor mobile drawer (signed-in users get the bottom tab bar instead). */
function PublicMobileDrawer({
  signInHref,
  signUpHref,
}: {
  signInHref: string;
  signUpHref: string;
}) {
  const [open, setOpen] = useState(false);
  const links = [
    { to: appHref(""), label: "Home" },
    ...PUBLIC_NAV.map(({ to, label }) => ({ to, label })),
    { to: signInHref, label: "Sign in" },
    { to: signUpHref, label: "Get started" },
  ];

  return (
    <Drawer open={open} onOpenChange={setOpen} direction="right">
      <DrawerTrigger asChild>
        <Button variant="outline" size="icon" className="lg:hidden" aria-label="Open menu">
          <Menu className="size-5" />
        </Button>
      </DrawerTrigger>
      <DrawerContent className="max-w-[min(100%,380px)] gap-0 border-l p-0 data-[vaul-drawer-direction=right]:h-full">
        <DrawerHeader className="flex flex-row items-center justify-between gap-3 text-left">
          <DrawerTitle>Menu</DrawerTitle>
          <DrawerClose asChild>
            <Button variant="ghost" size="icon" className="shrink-0" aria-label="Close menu">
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
              className="rounded-lg px-3 py-3 text-sm font-medium hover:bg-accent"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </DrawerContent>
    </Drawer>
  );
}

function MemberHeaderRight() {
  const badges = useCustomerNavBadges();
  return <MemberActions unreadMessages={badges.unreadMessages} />;
}

function MemberHeaderNav() {
  const badges = useCustomerNavBadges();
  return <MemberNav unpaidInvoices={badges.unpaidInvoices} />;
}

export function SiteHeader() {
  const location = useLocation();
  const pathname = location.pathname;
  const session = useAuthSession();
  const signedIn = Boolean(
    session?.accessToken && session.user?.role === "customer",
  );
  const returnAfterAuth = buildCustomerReturnUrl(`${pathname}${location.search}`);
  const signInHref = customerSignInUrl(returnAfterAuth);
  const signUpHref = customerSignUpUrl(
    buildCustomerReturnUrl(appHref("dashboard")),
  );

  const logoTo = signedIn ? appHref("dashboard") : appHref("");

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="flex h-16 w-full items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Logo to={logoTo} />

        {signedIn ? <MemberHeaderNav /> : <PublicNav />}

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {signedIn ? (
            <MemberHeaderRight />
          ) : (
            <>
              <Button variant="ghost" className="hidden sm:inline-flex" asChild>
                <Link to={signInHref}>Sign in</Link>
              </Button>
              <Button className="hidden sm:inline-flex" asChild>
                <Link to={signUpHref}>Get started</Link>
              </Button>
              <Button size="sm" className="sm:hidden" asChild>
                <Link to={signInHref}>Sign in</Link>
              </Button>
              <CustomerThemeMenu />
              <PublicMobileDrawer signInHref={signInHref} signUpHref={signUpHref} />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
