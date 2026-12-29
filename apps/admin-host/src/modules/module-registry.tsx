import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Building2,
  CalendarCheck,
  CreditCard,
  ClipboardList,
  FileSignature,
  FileText,
  KeyRound,
  Landmark,
  LayoutDashboard,
  MessageSquare,
  Package,
  Shield,
  Users,
  Wrench,
  Vault,
} from "lucide-react";
import type { RouteObject } from "react-router-dom";
import { Link, Navigate, useLocation } from "react-router-dom";
import { authShellRoutesAdminHost } from "@repo/auth-ui";
import { Button, RouteErrorFallback } from "@repo/ui";
import { analyticsReportingRoutes } from "@repo/analytics-reporting";
import { bookingReservationRoutes } from "@repo/booking-reservation";
import { contractAgreementRoutes, holdingDepositAgreementRoutes } from "@repo/contract-agreement";
import { workspaceRoutes } from "@repo/workspace";
import { rentalServiceRoutes } from "@repo/rental-service";
import { communicationNotificationRoutes } from "@repo/communication-notification";
import { maintenanceServiceRoutes } from "@repo/maintenance-service";
import { propertyManagementRoutes } from "@repo/property-management";
import { roleAndPermissionRoutes } from "@repo/role-and-permission";
import { COMPANY_SERVICES_MODULE_LABEL, serviceOfferRoutes } from "@repo/service-offer";
import { tenantManagementRoutes } from "@repo/tenant-management";
import { AdminLayout } from "@/components/shell/AdminLayout";
import { BillingLayout } from "@/pages/billing/BillingLayout";
import { BillingGeneratedReceiptDetailPage } from "@/pages/billing/BillingGeneratedReceiptDetailPage";
import { TaxInvoiceDetailPage } from "@/pages/billing/TaxInvoiceDetailPage";
import { InvoiceFormPage } from "@/pages/billing/InvoiceFormPage";
import {
  TaxInvoiceFormPage,
  CustomerReceiptFormPage,
  TaxReceiptFormPage,
} from "@/pages/billing/TaxInvoiceFormPage";
import { BillingInvoicesPage } from "@/pages/BillingInvoicesPage";
import { MemoDetailPage } from "@/pages/billing/MemoDetailPage";
import { MemoFormPage } from "@/pages/billing/MemoFormPage";
import { ReportsPage } from "@/pages/reports/ReportsPage";
import { SummaryReceiptReportPage } from "@/pages/reports/SummaryReceiptReportPage";
import { MemoListPage } from "@/pages/billing/MemoListPage";
import { AdditionalFormsLayout } from "@/pages/additional-forms/AdditionalFormsLayout";
import { AdditionalFormTemplateEditorPage } from "@/pages/AdditionalFormTemplateEditorPage";
import { AdditionalFormTemplatesPage } from "@/pages/AdditionalFormTemplatesPage";
import { DocumentsPage } from "@/pages/DocumentsPage";
import { HomePage } from "@/pages/HomePage";
import { AdminUserProfilePage } from "@/pages/profile/AdminUserProfilePage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PlaceholderPage } from "@/pages/PlaceholderPage";
import { OrganizationsLayout } from "@/pages/organizations/OrganizationsLayout";
import { OrganizationsListPage } from "@/pages/organizations/OrganizationsListPage";
import { OrganizationCreatePage } from "@/pages/organizations/OrganizationCreatePage";
import { OrganizationDetailPage } from "@/pages/organizations/OrganizationDetailPage";
import { OrganizationSettingsPage } from "@/pages/organization-settings/OrganizationSettingsPage";
import { OrganizationSettingsEditPage } from "@/pages/organization-settings/OrganizationSettingsEditPage";
import { SelectOrganizationPage } from "@/pages/organizations/SelectOrganizationPage";
import { ModuleId } from "./module-ids";
import { RequireAdminSession } from "@/auth/RequireAdminSession";
import { RequireSelectedOrganization } from "@/auth/RequireSelectedOrganization";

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
  {
    moduleId: ModuleId.Workspace,
    to: "/workspace",
    label: "My Workspace",
    icon: LayoutDashboard,
    section: "main",
  },
  {
    moduleId: ModuleId.Analytics,
    to: "/analytics",
    label: "Analytics & Reports",
    icon: BarChart3,
    section: "main",
  },
  {
    moduleId: ModuleId.PropertyManagement,
    to: "/properties",
    label: "Properties",
    icon: Building2,
    section: "main",
  },
  {
    moduleId: ModuleId.Bookings,
    to: "/bookings",
    label: "Bookings & Rooms",
    icon: CalendarCheck,
    section: "main",
  },
  {
    moduleId: ModuleId.Tenants,
    to: "/tenants",
    label: "Customers & Users",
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
    label: COMPANY_SERVICES_MODULE_LABEL,
    icon: Package,
    section: "main",
  },
  {
    moduleId: ModuleId.ContractAgreement,
    to: "/contracts",
    label: "Contracts & Leases",
    icon: FileSignature,
    section: "main",
  },
  {
    moduleId: ModuleId.HoldingDepositAgreement,
    to: "/holding-deposit-agreements",
    label: "Holding Deposits",
    icon: Vault,
    section: "main",
  },
  {
    moduleId: ModuleId.RentalService,
    to: "/rental-service",
    label: "Rental Contracts",
    icon: KeyRound,
    section: "main",
  },
  {
    moduleId: ModuleId.Billing,
    to: "/billing",
    label: "Billing & Payments",
    icon: CreditCard,
    section: "main",
  },
  {
    moduleId: ModuleId.Maintenance,
    to: "/maintenance",
    label: "Maintenance",
    icon: Wrench,
    section: "main",
  },
  {
    moduleId: ModuleId.Communications,
    to: "/communications",
    label: "Communications",
    icon: MessageSquare,
    section: "main",
  },
  {
    moduleId: ModuleId.Documents,
    to: "/documents",
    label: "Documents",
    icon: FileText,
    section: "lower",
  },
  {
    moduleId: ModuleId.AdditionalForms,
    to: "/additional-forms",
    label: "Form Templates",
    icon: ClipboardList,
    section: "lower",
  },
  {
    moduleId: ModuleId.Users,
    to: "/users/roles",
    label: "Roles & Access",
    icon: Shield,
    section: "lower",
  },
];

export function isModuleAllowed(
  allowed: ReadonlySet<string>,
  moduleId: ModuleId,
): boolean {
  // Dashboard has no backend RBAC module ID yet (not in organization-module-nav's
  // catalog), so treat it as always-on like Core until the backend assigns one.
  if (moduleId === ModuleId.Core || moduleId === ModuleId.Workspace) return true;
  return allowed.has(moduleId);
}

function isAllowed(allowed: ReadonlySet<string>, moduleId: ModuleId): boolean {
  return isModuleAllowed(allowed, moduleId);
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
 * Route tree for the admin shell: workspace (core) plus gated placeholder and module routes.
 */
function RedirectDashboardToWorkspace() {
  const { pathname, search, hash } = useLocation();
  const next = `${pathname.replace(/^\/dashboard/, "/workspace")}${search}${hash}`;
  return <Navigate to={next} replace />;
}

export function createAdminRouteObjects(
  allowed: ReadonlySet<string>,
): RouteObject[] {
  const children: RouteObject[] = [
    { index: true, element: <Navigate to="/home" replace /> },
    { path: "home", element: <HomePage /> },
    { path: "profile", element: <AdminUserProfilePage /> },
    { path: "profile/:userId", element: <AdminUserProfilePage /> },
    { path: "organization-settings", element: <OrganizationSettingsPage /> },
    { path: "organization-settings/edit", element: <OrganizationSettingsEditPage /> },
  ];

  for (const def of PLACEHOLDER_ROUTES) {
    if (isAllowed(allowed, def.moduleId)) {
      children.push({
        path: def.path,
        element: <PlaceholderPage title={def.title} />,
      });
    }
  }

  if (isAllowed(allowed, ModuleId.Workspace)) {
    children.push({
      path: "dashboard/*",
      element: <RedirectDashboardToWorkspace />,
    });
    children.push({
      path: "dashboard",
      element: <RedirectDashboardToWorkspace />,
    });
    children.push(workspaceRoutes);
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
  if (isAllowed(allowed, ModuleId.ContractAgreement)) {
    children.push(contractAgreementRoutes);
  }
  if (isAllowed(allowed, ModuleId.HoldingDepositAgreement)) {
    children.push(holdingDepositAgreementRoutes);
  }
  if (isAllowed(allowed, ModuleId.RentalService)) {
    children.push(rentalServiceRoutes);
  }
  if (isAllowed(allowed, ModuleId.Reports)) {
    children.push(
      { path: "reports", element: <ReportsPage /> },
      { path: "reports/summary-receipt", element: <SummaryReceiptReportPage /> },
    );
  }
  if (isAllowed(allowed, ModuleId.Billing)) {
    children.push({
      path: "billing",
      element: <BillingLayout />,
      children: [
        { index: true, element: <BillingInvoicesPage /> },
        { path: "invoice/new", element: <InvoiceFormPage /> },
        { path: "invoice/edit/:invoiceId", element: <InvoiceFormPage /> },
        { path: "tax-invoice/new", element: <InvoiceFormPage /> },
        { path: "tax-invoice/edit/:invoiceId", element: <InvoiceFormPage /> },
        { path: "receipt/new", element: <TaxReceiptFormPage /> },
        { path: "tax-invoice-receipt/new", element: <TaxReceiptFormPage /> },
        { path: "tax-invoice/:invoiceId", element: <TaxInvoiceDetailPage /> },
        {
          path: "generated-receipt",
          element: <BillingGeneratedReceiptDetailPage />,
        },
        {
          path: "generated-receipt/:receiptId",
          element: <BillingGeneratedReceiptDetailPage />,
        },
        {
          path: "customer-receipt/new",
          element: <CustomerReceiptFormPage />,
        },
        {
          path: "generated-customer-receipt/:receiptId",
          element: (
            <BillingGeneratedReceiptDetailPage
              key="customer-receipt"
              variant="customer"
            />
          ),
        },
        { path: "memos", element: <MemoListPage /> },
        { path: "memos/new", element: <MemoFormPage /> },
        { path: "memos/:memoId/edit", element: <MemoFormPage /> },
        { path: "memos/:memoId", element: <MemoDetailPage /> },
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
      path: "/select-organization",
      element: (
        <RequireAdminSession>
          <SelectOrganizationPage />
        </RequireAdminSession>
      ),
      errorElement: (
        <RouteErrorFallback>
          <Button asChild variant="outline" size="sm">
            <Link to="/select-organization">Retry workspace selection</Link>
          </Button>
        </RouteErrorFallback>
      ),
    },

    {
      path: "/",
      element: (
        <RequireAdminSession>
          <RequireSelectedOrganization>
            <AdminLayout />
          </RequireSelectedOrganization>
        </RequireAdminSession>
      ),
      errorElement: (
        <RouteErrorFallback>
          <Button asChild variant="outline" size="sm">
            <Link to="/home">Go to home</Link>
          </Button>
        </RouteErrorFallback>
      ),
      children,
    },
  ];
}
