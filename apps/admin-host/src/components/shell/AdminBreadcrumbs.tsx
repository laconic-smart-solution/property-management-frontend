import { Fragment, useMemo } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button, cn } from "@repo/ui";

const SEGMENT_LABELS: Record<string, string> = {
  home: "Command Center",
  workspace: "My Workspace",
  builder: "Layout Builder",
  analytics: "Analytics",
  revenue: "Revenue",
  bookings: "Bookings & Rooms",
  "customer-bookings": "Customer Bookings",
  properties: "Properties",
  overall: "Hierarchy Tree",
  projects: "Projects",
  buildings: "Buildings",
  floors: "Floors",
  units: "Units",
  contracts: "Contracts & Leases",
  "holding-deposit-agreements": "Holding Deposits",
  "holding-deposits": "Holding Deposits",
  "rental-service": "Rental Contracts",
  tenants: "Customers & Users",
  "service-offer": "Service Offerings",
  maintenance: "Maintenance",
  communications: "Communications",
  chats: "Chats",
  announcements: "Announcements",
  billing: "Billing & Payments",
  invoice: "Invoice",
  "tax-invoice": "Invoice",
  receipt: "Tax Invoice",
  "tax-invoice-receipt": "Tax Invoice",
  "generated-receipt": "Tax Invoice",
  "customer-receipt": "Receipt",
  "generated-customer-receipt": "Receipt",
  memos: "Credit / Debit Notes",
  documents: "Documents",
  "additional-forms": "Form Templates",
  organizations: "Organizations",
  "organization-settings": "Organization Settings",
  users: "Access Control",
  roles: "Roles & Access",
  profile: "Profile",
  reports: "Reports",
  "summary-receipt": "Summary Receipt Report",
  new: "New",
  edit: "Edit",
};

function formatSegment(segment: string): string {
  const mapped = SEGMENT_LABELS[segment];
  if (mapped) return mapped;
  if (/^\d+$/.test(segment)) return `#${segment}`;
  return segment
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

type Crumb = {
  label: string;
  to: string;
  isCurrent: boolean;
};

export function AdminBreadcrumbs({ className }: { className?: string }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const crumbs = useMemo<Crumb[]>(() => {
    const raw = pathname.split("/").filter(Boolean);
    if (raw.length === 0) {
      return [{ label: "Command Center", to: "/home", isCurrent: true }];
    }

    const list: Crumb[] = [];
    let acc = "";
    for (let i = 0; i < raw.length; i += 1) {
      const seg = raw[i]!;
      acc += `/${seg}`;
      // Skip redundant "customer-bookings" middle segment when under /bookings/customer-bookings/...
      if (seg === "customer-bookings" && raw[i - 1] === "bookings" && raw.length > 2) {
        continue;
      }
      list.push({
        label: formatSegment(seg),
        to: acc,
        isCurrent: i === raw.length - 1,
      });
    }
    return list;
  }, [pathname]);

  const showBack = crumbs.length > 1;
  const parentCrumb = showBack ? crumbs[crumbs.length - 2] : null;

  return (
    <div className={cn("flex min-w-0 items-center gap-1.5", className)}>
      {showBack ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={() => navigate(-1)}
          aria-label={parentCrumb ? `Back to ${parentCrumb.label}` : "Go back"}
          title="Go back"
        >
          <ArrowLeft className="size-4" aria-hidden />
        </Button>
      ) : null}

      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 items-center gap-1 overflow-hidden text-sm"
      >
        {crumbs.map((crumb, idx) => (
          <Fragment key={crumb.to}>
            {idx > 0 ? (
              <ChevronRight
                className="size-3.5 shrink-0 text-muted-foreground/60"
                aria-hidden
              />
            ) : null}
            {crumb.isCurrent ? (
              <span className="truncate font-semibold text-foreground">
                {crumb.label}
              </span>
            ) : (
              <Link
                to={crumb.to}
                className="hidden truncate text-muted-foreground transition-colors hover:text-foreground sm:inline"
              >
                {crumb.label}
              </Link>
            )}
          </Fragment>
        ))}
      </nav>
    </div>
  );
}
