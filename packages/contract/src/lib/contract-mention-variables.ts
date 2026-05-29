import type { MentionVariable } from "@repo/ui";

/**
 * Canonical list of mention token IDs the backend's `ContractMentionResolver` knows
 * how to resolve. Keep keys camelCase and stable — they're persisted in saved
 * answer HTML as `data-mention-id="…"` and the backend matches on this string.
 */
export const CONTRACT_MENTION_IDS = [
  // Customer
  "customerName",
  "customerFirstName",
  "customerLastName",
  "customerEmail",
  "customerUsername",
  // Services & billing
  "serviceNames",
  "agreedPaymentAmount",
  "billingCycle",
  // Contract dates & terms
  "startDate",
  "endDate",
  "paymentDueDay",
  "cancellationNotice",
  "contractId",
  // Property
  "propertyEntityType",
  "unitName",
  "unitCode",
  "unitPricePerMonth",
  "unitFloorName",
] as const;

export type ContractMentionId = (typeof CONTRACT_MENTION_IDS)[number];

const CATEGORY_CUSTOMER = "Customer";
const CATEGORY_SERVICE = "Service & billing";
const CATEGORY_DATES = "Contract terms";
const CATEGORY_PROPERTY = "Property";

const thbFormat = new Intl.NumberFormat("en-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 2,
});

function billingCycleHuman(c: string | null | undefined): string {
  if (!c) return "";
  return c
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (x) => x.toUpperCase());
}

function joinNonEmpty(parts: Array<string | null | undefined>, sep = " "): string {
  return parts.filter((x): x is string => !!x && x.trim().length > 0).join(sep).trim();
}

export type ContractMentionContext = {
  customer?: {
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    username?: string | null;
  } | null;
  services?: Array<{ id: number; serviceName?: string | null }>;
  agreedPaymentAmountThb?: number | null;
  billingCycle?: string | null;
  contractStartDate?: string | null;
  contractEndDate?: string | null;
  invoiceDueDayOfMonth?: number | null;
  cancellationNoticePeriod?: number | null;
  contractId?: number | null;
  propertyEntityType?: string | null;
  unit?: {
    name?: string | null;
    code?: string | null;
    pricePerMonth?: number | null;
    floorDisplayName?: string | null;
  } | null;
};

/**
 * Build the mention picker entries for a contract template editor.
 *
 * Each variable's `preview` reflects the live value when known (so the user
 * sees what the chip will resolve to). When live data is missing the entry
 * is still included so the user can pre-write template text — only the
 * preview falls back to "(not set)" / hidden.
 */
export function buildContractMentionVariables(ctx: ContractMentionContext): MentionVariable[] {
  const list: MentionVariable[] = [];

  const customerFull = joinNonEmpty([ctx.customer?.firstName, ctx.customer?.lastName]);
  list.push(
    {
      id: "customerName",
      label: "Customer full name",
      category: CATEGORY_CUSTOMER,
      preview: customerFull || ctx.customer?.username || ctx.customer?.email || undefined,
    },
    {
      id: "customerFirstName",
      label: "Customer first name",
      category: CATEGORY_CUSTOMER,
      preview: ctx.customer?.firstName ?? undefined,
    },
    {
      id: "customerLastName",
      label: "Customer last name",
      category: CATEGORY_CUSTOMER,
      preview: ctx.customer?.lastName ?? undefined,
    },
    {
      id: "customerEmail",
      label: "Customer email",
      category: CATEGORY_CUSTOMER,
      preview: ctx.customer?.email ?? undefined,
    },
    {
      id: "customerUsername",
      label: "Customer username",
      category: CATEGORY_CUSTOMER,
      preview: ctx.customer?.username ?? undefined,
    },
  );

  const serviceNames = (ctx.services ?? [])
    .map((s) => s.serviceName?.trim())
    .filter((s): s is string => !!s);
  list.push(
    {
      id: "serviceNames",
      label: "Service name(s)",
      category: CATEGORY_SERVICE,
      preview: serviceNames.length > 0 ? serviceNames.join(", ") : undefined,
    },
    {
      id: "agreedPaymentAmount",
      label: "Agreed payment amount",
      category: CATEGORY_SERVICE,
      preview:
        ctx.agreedPaymentAmountThb != null && Number.isFinite(ctx.agreedPaymentAmountThb)
          ? thbFormat.format(ctx.agreedPaymentAmountThb)
          : undefined,
    },
    {
      id: "billingCycle",
      label: "Billing cycle",
      category: CATEGORY_SERVICE,
      preview: billingCycleHuman(ctx.billingCycle) || undefined,
    },
  );

  list.push(
    {
      id: "startDate",
      label: "Contract start date",
      category: CATEGORY_DATES,
      preview: ctx.contractStartDate ?? undefined,
    },
    {
      id: "endDate",
      label: "Contract end date",
      category: CATEGORY_DATES,
      preview: ctx.contractEndDate ?? undefined,
    },
    {
      id: "paymentDueDay",
      label: "Payment due day (of month)",
      category: CATEGORY_DATES,
      preview:
        ctx.invoiceDueDayOfMonth != null && ctx.invoiceDueDayOfMonth > 0
          ? String(ctx.invoiceDueDayOfMonth)
          : undefined,
    },
    {
      id: "cancellationNotice",
      label: "Cancellation notice (days)",
      category: CATEGORY_DATES,
      preview:
        ctx.cancellationNoticePeriod != null && ctx.cancellationNoticePeriod >= 0
          ? `${ctx.cancellationNoticePeriod} days`
          : undefined,
    },
    {
      id: "contractId",
      label: "Contract ID",
      category: CATEGORY_DATES,
      preview:
        ctx.contractId != null && ctx.contractId > 0
          ? `#${ctx.contractId}`
          : undefined,
    },
  );

  list.push(
    {
      id: "propertyEntityType",
      label: "Property entity type",
      category: CATEGORY_PROPERTY,
      preview: ctx.propertyEntityType?.toLowerCase() ?? undefined,
    },
    {
      id: "unitName",
      label: "Unit name",
      category: CATEGORY_PROPERTY,
      preview: ctx.unit?.name ?? undefined,
    },
    {
      id: "unitCode",
      label: "Unit code",
      category: CATEGORY_PROPERTY,
      preview: ctx.unit?.code ?? undefined,
    },
    {
      id: "unitPricePerMonth",
      label: "Unit price / month",
      category: CATEGORY_PROPERTY,
      preview:
        ctx.unit?.pricePerMonth != null && Number.isFinite(ctx.unit.pricePerMonth)
          ? thbFormat.format(ctx.unit.pricePerMonth)
          : undefined,
    },
    {
      id: "unitFloorName",
      label: "Floor name",
      category: CATEGORY_PROPERTY,
      preview: ctx.unit?.floorDisplayName ?? undefined,
    },
  );

  return list;
}
