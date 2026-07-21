import { lazy, Suspense, type ReactNode } from "react";
import { ModuleId, type ModuleNavItem } from "@/modules";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { formatHomeMetricValue } from "@/features/home/home-module-summary.map";
import { HomeModuleTabFallback } from "@/features/home/HomeModuleTabFallback";
import { HomeCommQueryScope } from "@/features/home/HomeCommQueryScope";
import { HomeContractAgreementQueryScope } from "@/features/home/HomeContractAgreementQueryScope";
import { HomeMaintenanceQueryScope } from "@/features/home/HomeMaintenanceQueryScope";
import { HomePrtyQueryScope } from "@/features/home/HomePrtyQueryScope";
import { HomeRentalServiceQueryScope } from "@/features/home/HomeRentalServiceQueryScope";
import { HomeSvoQueryScope } from "@/features/home/HomeSvoQueryScope";
import { HomeTnntQueryScope } from "@/features/home/HomeTnntQueryScope";

const HomeOrganizationsPanel = lazy(async () => {
  const m = await import("@/features/home/HomeOrganizationsPanel");
  return { default: m.HomeOrganizationsPanel };
});

const HomePropertyManagementPanel = lazy(async () => {
  const m = await import("@/features/home/HomePropertyManagementPanel");
  return { default: m.HomePropertyManagementPanel };
});

const HomeUsersPanel = lazy(async () => {
  const m = await import("@/features/home/HomeUsersPanel");
  return { default: m.HomeUsersPanel };
});

const HomeBookingsPanel = lazy(async () => {
  const m = await import("@/features/home/HomeBookingsPanel");
  return { default: m.HomeBookingsPanel };
});

const HomeAnalyticsPanel = lazy(async () => {
  const m = await import("@/features/home/HomeAnalyticsPanel");
  return { default: m.HomeAnalyticsPanel };
});

const HomeServiceOfferPanel = lazy(async () => {
  const m = await import("@/features/home/HomeServiceOfferPanel");
  return { default: m.HomeServiceOfferPanel };
});

const HomeContractAgreementPanel = lazy(async () => {
  const m = await import("@/features/home/HomeContractAgreementPanel");
  return { default: m.HomeContractAgreementPanel };
});

const HomeHoldingDepositPanel = lazy(async () => {
  const m = await import("@/features/home/HomeHoldingDepositPanel");
  return { default: m.HomeHoldingDepositPanel };
});

const HomeRentalServicePanel = lazy(async () => {
  const m = await import("@/features/home/HomeRentalServicePanel");
  return { default: m.HomeRentalServicePanel };
});

const HomeBillingPanel = lazy(async () => {
  const m = await import("@/features/home/HomeBillingPanel");
  return { default: m.HomeBillingPanel };
});

const HomeMaintenancePanel = lazy(async () => {
  const m = await import("@/features/home/HomeMaintenancePanel");
  return { default: m.HomeMaintenancePanel };
});

const HomeCommunicationsPanel = lazy(async () => {
  const m = await import("@/features/home/HomeCommunicationsPanel");
  return { default: m.HomeCommunicationsPanel };
});

const HomeDocumentsPanel = lazy(async () => {
  const m = await import("@/features/home/HomeDocumentsPanel");
  return { default: m.HomeDocumentsPanel };
});

const HomeAdditionalFormsPanel = lazy(async () => {
  const m = await import("@/features/home/HomeAdditionalFormsPanel");
  return { default: m.HomeAdditionalFormsPanel };
});

const HomeAccessControlPanel = lazy(async () => {
  const m = await import("@/features/home/HomeAccessControlPanel");
  return { default: m.HomeAccessControlPanel };
});

function withSuspense(children: ReactNode) {
  return <Suspense fallback={<HomeModuleTabFallback />}>{children}</Suspense>;
}

/**
 * Active module panel — each allowed home module renders live module content.
 */
export function HomeModuleTabPanel({
  module,
  summary,
}: {
  module: ModuleNavItem;
  summary?: HomeModuleSummary;
}) {
  if (module.moduleId === ModuleId.Organizations) {
    return withSuspense(<HomeOrganizationsPanel />);
  }

  if (module.moduleId === ModuleId.PropertyManagement) {
    return withSuspense(
      <HomePrtyQueryScope>
        <HomePropertyManagementPanel summary={summary} />
      </HomePrtyQueryScope>,
    );
  }

  if (module.moduleId === ModuleId.Tenants) {
    return withSuspense(
      <HomeTnntQueryScope>
        <HomeUsersPanel summary={summary} />
      </HomeTnntQueryScope>,
    );
  }

  if (module.moduleId === ModuleId.Bookings) {
    return withSuspense(<HomeBookingsPanel summary={summary} />);
  }

  if (module.moduleId === ModuleId.Analytics) {
    return withSuspense(<HomeAnalyticsPanel summary={summary} />);
  }

  if (module.moduleId === ModuleId.ServiceOffer) {
    return withSuspense(
      <HomeSvoQueryScope>
        <HomeServiceOfferPanel summary={summary} />
      </HomeSvoQueryScope>,
    );
  }

  if (module.moduleId === ModuleId.ContractAgreement) {
    return withSuspense(
      <HomeContractAgreementQueryScope>
        <HomeContractAgreementPanel summary={summary} />
      </HomeContractAgreementQueryScope>,
    );
  }

  if (module.moduleId === ModuleId.HoldingDepositAgreement) {
    return withSuspense(
      <HomeContractAgreementQueryScope>
        <HomeHoldingDepositPanel summary={summary} />
      </HomeContractAgreementQueryScope>,
    );
  }

  if (module.moduleId === ModuleId.RentalService) {
    return withSuspense(
      <HomeRentalServiceQueryScope>
        <HomeRentalServicePanel summary={summary} />
      </HomeRentalServiceQueryScope>,
    );
  }

  if (module.moduleId === ModuleId.Billing) {
    return withSuspense(<HomeBillingPanel summary={summary} />);
  }

  if (module.moduleId === ModuleId.Maintenance) {
    return withSuspense(
      <HomeMaintenanceQueryScope>
        <HomeMaintenancePanel summary={summary} />
      </HomeMaintenanceQueryScope>,
    );
  }

  if (module.moduleId === ModuleId.Communications) {
    return withSuspense(
      <HomeCommQueryScope>
        <HomeCommunicationsPanel summary={summary} />
      </HomeCommQueryScope>,
    );
  }

  if (module.moduleId === ModuleId.Documents) {
    return withSuspense(
      <HomePrtyQueryScope>
        <HomeDocumentsPanel summary={summary} />
      </HomePrtyQueryScope>,
    );
  }

  if (module.moduleId === ModuleId.AdditionalForms) {
    return withSuspense(<HomeAdditionalFormsPanel summary={summary} />);
  }

  if (module.moduleId === ModuleId.Users) {
    return withSuspense(<HomeAccessControlPanel summary={summary} />);
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <module.icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">{module.label}</h2>
          <p className="text-sm text-muted-foreground">
            Tracker content for this module will appear here.
          </p>
        </div>
      </div>

      {summary && summary.metrics.length > 0 ? (
        <dl className="mt-5 grid gap-3 sm:grid-cols-3">
          {summary.metrics.map((metric) => (
            <div
              key={metric.key}
              className="rounded-lg border border-border/80 bg-muted/30 px-3 py-2.5"
            >
              <dt className="text-xs font-medium text-muted-foreground">
                {metric.label}
              </dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                {formatHomeMetricValue(metric)}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}
