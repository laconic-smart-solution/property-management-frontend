import { createContext, useCallback, useContext, useEffect } from "react";
import { Navigate, Outlet, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import {
  clearOrganizationIdCookie,
  writeOrganizationIdToCookie,
} from "@repo/auth-shared";
import { fetchCustomerOrganizationByCode } from "@customer-app/shared/services/customer-organization.service";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { setCustomerOrganizationId } from "@customer-app/shared/lib/customer-org-header";
import { customerOrganizationDisplayName } from "@customer-app/shared/lib/customer-org-brand";
import type { CustomerOrganizationDto } from "@customer-app/shared/types/customer-organization.types";

export type CustomerOrganizationContextValue = {
  organizationCode: string;
  organization: CustomerOrganizationDto;
  /** Absolute path prefix for links, e.g. `orgHref()` → `/acme`, `orgHref('dashboard')` → `/acme/dashboard`. */
  orgHref: (path?: string) => string;
};

const CustomerOrganizationContext =
  createContext<CustomerOrganizationContextValue | null>(null);

export function useCustomerOrganization(): CustomerOrganizationContextValue {
  const ctx = useContext(CustomerOrganizationContext);
  if (!ctx) {
    throw new Error(
      "useCustomerOrganization must be used within an organization route",
    );
  }
  return ctx;
}

/** Optional hook for components that render both inside and outside org routes (prefer requiring org routes only). */
export function useCustomerOrganizationNullable(): CustomerOrganizationContextValue | null {
  return useContext(CustomerOrganizationContext);
}

function OrganizationDocumentTitle({
  organization,
  organizationCode,
}: {
  organization: CustomerOrganizationDto;
  organizationCode: string;
}) {
  useEffect(() => {
    const name = customerOrganizationDisplayName(
      organization,
      organizationCode,
    );
    const previous = document.title;
    document.title = `${name} — Customer`;
    return () => {
      document.title = previous;
    };
  }, [organization.id, organization.name, organizationCode]);
  return null;
}

/**
 * Resolves `:organizationCode` from the URL, loads org via GET `/api/v1/organizations/code/{code}`,
 * sets tenant id for axios ({@link attachCustomerOrganizationIdInterceptor}), and renders nested routes.
 */
export function OrganizationRouteLayout() {
  const { organizationCode = "" } = useParams<{ organizationCode: string }>();
  const queryClient = useQueryClient();

  const orgQuery = useQuery({
    queryKey: ["customer-organization", organizationCode],
    queryFn: () => fetchCustomerOrganizationByCode(organizationCode),
    enabled: organizationCode.length > 0,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  useEffect(() => {
    setCustomerOrganizationId(null);
    clearOrganizationIdCookie();
  }, [organizationCode]);

  useEffect(() => {
    const id = orgQuery.data?.id;
    if (id != null) {
      const idStr = String(id);
      setCustomerOrganizationId(idStr);
      writeOrganizationIdToCookie(idStr);
    }
  }, [orgQuery.data?.id]);

  useEffect(() => {
    return () => {
      setCustomerOrganizationId(null);
      clearOrganizationIdCookie();
    };
  }, []);

  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: customerKeys.all });
  }, [organizationCode, queryClient]);

  const orgHref = useCallback(
    (path = "") => {
      const trimmed = path.replace(/^\/+/, "");
      return trimmed === ""
        ? `/${organizationCode}`
        : `/${organizationCode}/${trimmed}`;
    },
    [organizationCode],
  );

  if (!organizationCode) {
    return <Navigate to="/" replace />;
  }

  if (orgQuery.isPending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
      </div>
    );
  }

  if (orgQuery.isError || !orgQuery.data) {
    const message =
      orgQuery.error instanceof Error
        ? orgQuery.error.message
        : "Unable to load this organization.";
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="text-lg font-medium text-foreground">
          Organization unavailable
        </p>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>
      </div>
    );
  }

  // Apply tenant header before child routes mount so first API calls are org-scoped.
  setCustomerOrganizationId(String(orgQuery.data.id));

  const value: CustomerOrganizationContextValue = {
    organizationCode,
    organization: orgQuery.data,
    orgHref,
  };

  return (
    <CustomerOrganizationContext.Provider value={value}>
      <OrganizationDocumentTitle
        organization={orgQuery.data}
        organizationCode={organizationCode}
      />
      <Outlet />
    </CustomerOrganizationContext.Provider>
  );
}

/** Route segment redirect helper (Navigate cannot read params statically in route configs). */
export function NavigateOrgTo({ to }: { to: string }) {
  const { organizationCode = "" } = useParams<{ organizationCode: string }>();
  const path = to.replace(/^\/+/, "");
  return <Navigate replace to={`/${organizationCode}/${path}`} />;
}
