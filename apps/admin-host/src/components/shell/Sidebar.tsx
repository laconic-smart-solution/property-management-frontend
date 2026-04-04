import {
  BarChart3,
  Building2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Plug,
  Shield,
  Users,
  Wrench,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "@repo/ui";

const mainNav: { to: string; label: string; icon: typeof LayoutDashboard }[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/properties", label: "Property Management", icon: Building2 },
  { to: "/bookings", label: "Booking & Reservation", icon: CalendarCheck },
  { to: "/tenants", label: "Tenant & Customer", icon: Users },
  { to: "/billing", label: "Billing & Payment", icon: CreditCard },
  { to: "/maintenance", label: "Maintenance & Service", icon: Wrench },
  { to: "/communications", label: "Communication & Notification", icon: MessageSquare },
  { to: "/analytics", label: "Analytics & Reporting", icon: BarChart3 },
];

const lowerNav: { to: string; label: string; icon: typeof Shield }[] = [
  { to: "/users", label: "User & Access Control", icon: Shield },
  { to: "/integrations", label: "Integration & API", icon: Plug },
  { to: "/documents", label: "Document Management", icon: FileText },
];

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-stone-700 bg-stone-900 text-stone-300 transition-[width] duration-200 ease-out",
        collapsed ? "w-[72px]" : "w-64",
      )}
    >
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-3">
        {mainNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-2 py-2 text-sm font-medium transition-colors duration-200",
                isActive
                  ? "border-l-2 border-primary bg-primary/12 text-primary"
                  : "border-l-2 border-transparent text-stone-400 hover:bg-stone-800 hover:text-stone-100",
              )
            }
          >
            <item.icon className="size-5 flex-shrink-0" aria-hidden />
            {!collapsed ? <span className="truncate">{item.label}</span> : null}
          </NavLink>
        ))}
        <div className="my-3 border-t border-stone-700/80" role="separator" />
        {lowerNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-2 py-2 text-sm font-medium transition-colors duration-200",
                isActive
                  ? "border-l-2 border-primary bg-primary/12 text-primary"
                  : "border-l-2 border-transparent text-stone-400 hover:bg-stone-800 hover:text-stone-100",
              )
            }
          >
            <item.icon className="size-5 flex-shrink-0" aria-hidden />
            {!collapsed ? <span className="truncate">{item.label}</span> : null}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-stone-800 p-2">
        <button
          type="button"
          onClick={onToggle}
          className="flex w-full items-center justify-center gap-2 rounded-md px-2 py-2 text-sm font-medium text-stone-400 hover:bg-stone-800 hover:text-stone-100"
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="size-5" aria-hidden />
          ) : (
            <>
              <ChevronLeft className="size-5" aria-hidden />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
