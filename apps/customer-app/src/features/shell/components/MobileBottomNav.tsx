import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { LogOut, MoreHorizontal } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  cn,
} from "@repo/ui";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { signOutAndRedirect } from "@customer-app/shared/lib/auth-actions";
import { CountBadge } from "@customer-app/features/shell/components/CountBadge";
import { useCustomerNavBadges } from "@customer-app/features/shell/hooks/useCustomerNavBadges";
import {
  MEMBER_NAV,
  MORE_NAV,
  hidesMobileBottomNav,
  isMemberNavActive,
  pathMatchesPrefix,
  type MemberNavKey,
} from "@customer-app/features/shell/lib/customer-nav";

/** Tabs shown in the bar; "My Spaces" lives under "More" on small screens. */
const TAB_KEYS: MemberNavKey[] = ["home", "explore", "bookings", "billing"];
const MORE_PREFIXES = [
  "/leases",
  "/holding-deposits",
  "/maintenance",
  "/messages",
  "/notifications",
  "/profile",
];

const tabClass =
  "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors";

function BottomNavInner() {
  const { pathname } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const badges = useCustomerNavBadges();

  const tabs = MEMBER_NAV.filter((item) => TAB_KEYS.includes(item.key));
  const moreActive = MORE_PREFIXES.some((p) => pathMatchesPrefix(pathname, p));
  const moreBadge = badges.unreadMessages + badges.unreadNotifications;

  return (
    <>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        {tabs.map((item) => {
          const active = isMemberNavActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.key}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={cn(
                tabClass,
                active ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="relative">
                <Icon className="size-5" />
                {item.key === "billing" ? (
                  <CountBadge
                    count={badges.unpaidInvoices}
                    tone="brass"
                    className="absolute -right-2 -top-1.5"
                  />
                ) : null}
              </span>
              {item.label}
              {active ? (
                <span className="absolute inset-x-6 top-0 h-0.5 rounded-b-full bg-primary" />
              ) : null}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          className={cn(
            tabClass,
            moreActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <span className="relative">
            <MoreHorizontal className="size-5" />
            <CountBadge count={moreBadge} className="absolute -right-2 -top-1.5" />
          </span>
          More
          {moreActive ? (
            <span className="absolute inset-x-6 top-0 h-0.5 rounded-b-full bg-primary" />
          ) : null}
        </button>
      </nav>
      {/* Spacer so page content and footer are never hidden behind the fixed bar. */}
      <div aria-hidden className="h-[calc(4rem+env(safe-area-inset-bottom))] shrink-0 lg:hidden" />

      <Drawer open={moreOpen} onOpenChange={setMoreOpen} direction="bottom">
        <DrawerContent className="gap-0 p-0">
          <DrawerHeader className="text-left">
            <DrawerTitle>More</DrawerTitle>
          </DrawerHeader>
          <ul className="grid grid-cols-1 gap-1 p-2 pb-4">
            {MORE_NAV.map((item) => {
              const Icon = item.icon;
              const count =
                item.badgeKey === "messages"
                  ? badges.unreadMessages
                  : item.badgeKey === "notifications"
                    ? badges.unreadNotifications
                    : 0;
              return (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-accent"
                  >
                    <Icon className="size-5 text-muted-foreground" />
                    <span className="flex-1">{item.label}</span>
                    <CountBadge count={count} />
                  </Link>
                </li>
              );
            })}
            <li>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  signOutAndRedirect();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-destructive hover:bg-destructive/10"
              >
                <LogOut className="size-5" />
                Sign out
              </button>
            </li>
          </ul>
        </DrawerContent>
      </Drawer>
    </>
  );
}

/** Fixed 5-tab bar for signed-in customers on phones. Renders nothing for visitors or on composer-heavy screens. */
export function MobileBottomNav() {
  const session = useAuthSession();
  const { pathname } = useLocation();
  const signedIn = Boolean(session?.accessToken && session.user?.role === "customer");
  if (!signedIn || hidesMobileBottomNav(pathname)) return null;
  return <BottomNavInner />;
}
