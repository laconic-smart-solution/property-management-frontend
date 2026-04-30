import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Building2,
  CalendarCheck,
  CreditCard,
  ClipboardList,
  FileText,
  MessageSquare,
  Package,
  Shield,
  Users,
  Wrench,
  Landmark,
} from "lucide-react";
import type { RouteObject } from "react-router-dom";
import { Navigate } from "react-router-dom";
import { authShellRoutesAdminHost } from "@repo/auth-ui";
import { analyticsReportingRoutes } from "@repo/analytics-reporting";
import { bookingReservationRoutes } from "@repo/booking-reservation";
import { communicationNotificationRoutes } from "@repo/communication-notification";
import { maintenanceServiceRoutes } from "@repo/maintenance-service";
import { propertyManagementRoutes } from "@repo/property-management";
import { roleAndPermissionRoutes } from "@repo/role-and-permission";
import { serviceOfferRoutes } from "@repo/service-offer";
import { tenantManagementRoutes } from "@repo/tenant-management";
import { AdminLayout } from "@/components/shell/AdminLayout";
import { BillingLayout } from "@/pages/billing/BillingLayout";
import { BillingGeneratedReceiptDetailPage } from "@/pages/billing/BillingGeneratedReceiptDetailPage";
import { TaxInvoiceDetailPage } from "@/pages/billing/TaxInvoiceDetailPage";
import {
  TaxInvoiceFormPage,
  TaxReceiptFormPage,
} from "@/pages/billing/TaxInvoiceFormPage";
import { BillingInvoicesPage } from "@/pages/BillingInvoicesPage";
import { AdditionalFormsLayout } from "@/pages/additional-forms/AdditionalFormsLayout";
import { AdditionalFormTemplateEditorPage } from "@/pages/AdditionalFormTemplateEditorPage";
import { AdditionalFormTemplatesPage } from "@/pages/AdditionalFormTemplatesPage";
import { DocumentsPage } from "@/pages/DocumentsPage";
import { AdminHomePage } from "@/pages/AdminHomePage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PlaceholderPage } from "@/pages/PlaceholderPage";
import { OrganizationsLayout } from "@/pages/organizations/OrganizationsLayout";
import { OrganizationsListPage } from "@/pages/organizations/OrganizationsListPage";
import { OrganizationCreatePage } from "@/pages/organizations/OrganizationCreatePage";
import { OrganizationDetailPage } from "@/pages/organizations/OrganizationDetailPage";
import { ModuleId } from "./module-ids";
import { RequireAdminSession } from "@/auth/RequireAdminSession";

export type ModuleNavItem = {
  moduleId: ModuleId;
  to: string;
  label: string;
  icon: LucideIcon;
  section: "main" | "lower";
};

const PLACEHOLDER_ROUTES: Array<{
  moduleId: ModuleId;
  path: string;
  title: string;
}> = [
  {
    moduleId: ModuleId.Integrations,
    path: "integrations",
    title: "Integration & API",
  },
];

export const MODULE_NAV_ITEMS: ModuleNavItem[] = [
  // Keep analytics first in sidebar as requested.
  {
    moduleId: ModuleId.Analytics,
    to: "/analytics",
    label: "Analytics & Reporting",
    icon: BarChart3,
    section: "main",
  },
  {
    moduleId: ModuleId.PropertyManagement,
    to: "/properties/overall",
    label: "Property Management",
    icon: Building2,
    section: "main",
  },
  {
    moduleId: ModuleId.Bookings,
    to: "/bookings",
    label: "Booking & Reservation",
    icon: CalendarCheck,
    section: "main",
  },
  {
    moduleId: ModuleId.Tenants,
    to: "/tenants",
    label: "Users",
    icon: Users,
    section: "main",
  },
  {
    moduleId: ModuleId.Organizations,
    to: "/organizations",
    label: "Organizations",
    icon: Landmark,
    section: "main",
  },
  {
    moduleId: ModuleId.ServiceOffer,
    to: "/service-offer",
    label: "Service Offer",
    icon: Package,
    section: "main",
  },
  {
    moduleId: ModuleId.Billing,
    to: "/billing",
    label: "Billing & Payment",
    icon: CreditCard,
    section: "main",
  },
  {
    moduleId: ModuleId.Maintenance,
    to: "/maintenance",
    label: "Maintenance & Service",
    icon: Wrench,
    section: "main",
  },
  {
    moduleId: ModuleId.Communications,
    to: "/communications",
    label: "Communication & Notification",
    icon: MessageSquare,
    section: "main",
  },
  {
    moduleId: ModuleId.Documents,
    to: "/documents",
    label: "Document Management",
    icon: FileText,
    section: "lower",
  },
  {
    moduleId: ModuleId.AdditionalForms,
    to: "/additional-forms",
    label: "Additional form templates",
    icon: ClipboardList,
    section: "lower",
  },
  {
    moduleId: ModuleId.Users,
    to: "/users/roles",
    label: "User & access control",
    icon: Shield,
    section: "lower",
  },
];

function isAllowed(allowed: ReadonlySet<string>, moduleId: ModuleId): boolean {
  return moduleId === ModuleId.Core || allowed.has(moduleId);
}

export function filterNavItemsForAllowedModules(allowed: ReadonlySet<string>): {
  main: ModuleNavItem[];
  lower: ModuleNavItem[];
} {
  const main: ModuleNavItem[] = [];
  const lower: ModuleNavItem[] = [];
  for (const item of MODULE_NAV_ITEMS) {
    if (!isAllowed(allowed, item.moduleId)) continue;
    if (item.section === "main") main.push(item);
    else lower.push(item);
  }
  return { main, lower };
}

/**
 * Intersects auth-filtered nav with org-scoped items from {@link useAvailableModules}.
 * - `null`: skip org gate (no org selected, or catalog not loaded yet, or load error).
 * - `[]`: org loaded but no mapped nav entries — yields empty module lists.
 */
export function gateNavItemsByOrganizationAccess(
  items: { main: ModuleNavItem[]; lower: ModuleNavItem[] },
  orgNavItems: ModuleNavItem[] | null,
): { main: ModuleNavItem[]; lower: ModuleNavItem[] } {
  if (orgNavItems == null) {
    return items;
  }
  const allowedSlugs = new Set(orgNavItems.map((i) => i.moduleId));
  return {
    main: items.main.filter((i) => allowedSlugs.has(i.moduleId)),
    lower: items.lower.filter((i) => allowedSlugs.has(i.moduleId)),
  };
}

/**
 * Route tree for the admin shell: dashboard (core) plus gated placeholder and module routes.
 */
export function createAdminRouteObjects(
  allowed: ReadonlySet<string>,
): RouteObject[] {
  const children: RouteObject[] = [
    { index: true, element: <Navigate to="/analytics" replace /> },
    { path: "home", element: <AdminHomePage /> },
  ];

  for (const def of PLACEHOLDER_ROUTES) {
    if (isAllowed(allowed, def.moduleId)) {
      children.push({
        path: def.path,
        element: <PlaceholderPage title={def.title} />,
      });
    }
  }

  if (isAllowed(allowed, ModuleId.PropertyManagement)) {
    children.push(propertyManagementRoutes);
  }
  if (isAllowed(allowed, ModuleId.Bookings)) {
    children.push(bookingReservationRoutes);
  }
  if (isAllowed(allowed, ModuleId.Tenants)) {
    children.push(tenantManagementRoutes);
  }
  if (isAllowed(allowed, ModuleId.Organizations)) {
    children.push({
      path: "organizations",
      element: <OrganizationsLayout />,
      children: [
        { index: true, element: <OrganizationsListPage /> },
        { path: "new", element: <OrganizationCreatePage /> },
        { path: ":organizationId", element: <OrganizationDetailPage /> },
      ],
    });
  }
  if (isAllowed(allowed, ModuleId.ServiceOffer)) {
    children.push(serviceOfferRoutes);
  }
  if (isAllowed(allowed, ModuleId.Billing)) {
    children.push({
      path: "billing",
      element: <BillingLayout />,
      children: [
        { index: true, element: <BillingInvoicesPage /> },
        { path: "tax-invoice/new", element: <TaxInvoiceFormPage /> },
        { path: "receipt/new", element: <TaxReceiptFormPage /> },
        { path: "tax-invoice/:invoiceId", element: <TaxInvoiceDetailPage /> },
        {
          path: "generated-receipt/:receiptId",
          element: <BillingGeneratedReceiptDetailPage />,
        },
      ],
    });
  }
  if (isAllowed(allowed, ModuleId.Communications)) {
    children.push(communicationNotificationRoutes);
  }
  if (isAllowed(allowed, ModuleId.Analytics)) {
    children.push(analyticsReportingRoutes);
  }
  if (isAllowed(allowed, ModuleId.Maintenance)) {
    children.push(maintenanceServiceRoutes);
  }
  if (isAllowed(allowed, ModuleId.Users)) {
    children.push(roleAndPermissionRoutes);
  }
  if (isAllowed(allowed, ModuleId.Documents)) {
    children.push({
      path: "documents",
      element: <DocumentsPage />,
    });
  }
  if (isAllowed(allowed, ModuleId.AdditionalForms)) {
    children.push({
      path: "additional-forms",
      element: <AdditionalFormsLayout />,
      children: [
        { index: true, element: <AdditionalFormTemplatesPage /> },
        { path: "new", element: <AdditionalFormTemplateEditorPage /> },
        {
          path: ":templateId/edit",
          element: <AdditionalFormTemplateEditorPage />,
        },
      ],
    });
  }

  children.push({ path: "*", element: <NotFoundPage /> });

  return [
    ...authShellRoutesAdminHost,

    {
      path: "/",
      element: (
        <RequireAdminSession>
          <AdminLayout />
        </RequireAdminSession>
      ),
      children,
    },
  ];
}
