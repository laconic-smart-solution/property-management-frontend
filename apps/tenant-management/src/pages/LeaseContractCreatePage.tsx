import { useDebounce } from "@repo/hooks";
import type { LeaseFormData } from "@repo/lease-pdf";
import { downloadLeasePdf, LeaseAgreementPreviewDialog } from "@repo/lease-pdf";
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  showToast,
  Textarea,
} from "@repo/ui";
import { Check, ChevronsUpDown, Download, Eye } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { Field } from "@tenant-management/components/Field";
import { LeaseContractStatusAdminSelect } from "@tenant-management/components/LeaseContractStatusAdminSelect";
import { cn } from "@tenant-management/lib/cn";
import { extractApiErrorMessage } from "@tenant-management/shared/api/extract-api-error-message";
import {
  useCreateTnntLeaseContract,
  useTnntLeaseContract,
  useUpdateTnntLeaseContract,
} from "@tenant-management/shared/queries/tnnt-lease-contract.query";
import { useTnntPrtyUnitsPageableSearch } from "@tenant-management/shared/queries/tnnt-prty-unit.query";
import { parseRouteId } from "@tenant-management/lib/parse-route-id";
import type { LeaseFormDataPayload } from "@tenant-management/shared/types/tnnt-api.types";

const STEPS = [
  { id: "parties", label: "Parties" },
  { id: "premises", label: "Premises" },
  { id: "term", label: "Term & rent" },
  { id: "rules", label: "Rules" },
  { id: "termination", label: "Termination" },
  { id: "review", label: "Legal & review" },
] as const;

const SAMPLE_FORM: LeaseFormDataPayload = {
  agreementDate: "",
  landlord: {
    type: "COMPANY",
    name: "",
    idNumber: "",
    address: "",
    phone: "",
    email: "",
  },
  tenant: {
    type: "INDIVIDUAL",
    name: "",
    idNumber: "",
    address: "",
    phone: "",
    email: "",
  },
  premises: {
    projectId: undefined,
    buildingId: undefined,
    floorId: undefined,
    unitId: undefined,
    furnishingStatus: "NONE",
    includedItems: "",
    usePurpose: "RESIDENTIAL",
    commercialUseDetails: "",
    possessionDate: "",
  },
  leaseStart: "",
  leaseEnd: "",
  minimumPeriod: "",
  rent: {
    amount: 0,
    currency: "THB",
    paymentDueDay: 1,
    paymentMethods: [],
    bankDetails: "",
  },
  deposit: { months: 2, amount: 0 },
  utilitiesIncluded: [],
  additionalCharges: [],
  latePayment: { gracePeriodDays: 0, feeType: "FIXED", feeValue: 0 },
  additionalRestrictions: "",
  facilitiesIncluded: [],
  facilityNotes: "",
  maxOccupants: 1,
  occupantNames: [],
  tenantResponsibilities: "",
  landlordResponsibilities: "",
  approvedAlterations: "",
  noticePeriod: { value: 30, unit: "DAYS" },
  earlyTerminationConditions: "",
  additionalMoveOutConditions: "",
  depositUsableFor: [],
  depositReturnDays: 30,
  settlementDeadline: { value: 30, unit: "DAYS" },
  renewal: { type: "MANUAL", noticeMonths: 1, terms: "" },
  liabilityClauses: "",
  generalProvisions: "",
  signatureMethod: "LATER",
  landlordSignatureDate: "",
  tenantSignatureDate: "",
  status: "DRAFT",
};

function toNumber(v: string): number | undefined {
  if (v.trim().length === 0) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function formatUnitLabel(unit: {
  id?: number;
  code?: string;
  name?: string;
  floorDisplayName?: string;
}) {
  const code = unit.code?.trim();
  const name = unit.name?.trim();
  const floor = unit.floorDisplayName?.trim();
  if (code && name) return `${code} - ${name}${floor ? ` (${floor})` : ""}`;
  if (name) return `${name}${floor ? ` (${floor})` : ""}`;
  if (code) return `${code}${floor ? ` (${floor})` : ""}`;
  return unit.id != null ? `Unit #${unit.id}` : "Unknown unit";
}

function parseLines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function formatLines(values: string[]): string {
  return values.join("\n");
}

function formatOccupants(
  values: { name: string; relationship: string }[],
): string {
  return values
    .map((v) => `${v.name}${v.relationship ? ` | ${v.relationship}` : ""}`)
    .join("\n");
}

function parseOccupants(
  value: string,
): { name: string; relationship: string }[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const [namePart, relationshipPart] = line.split("|");
      return {
        name: (namePart ?? "").trim(),
        relationship: (relationshipPart ?? "").trim(),
      };
    })
    .filter((row) => row.name.length > 0);
}

type PaymentMethodCode = "BANK_TRANSFER" | "CREDIT_CARD" | "CASH";

type PaymentDetails = {
  bankAccountName: string;
  bankAccountNumber: string;
  bankBranch: string;
  creditCardNumber: string;
  creditCardExpiration: string;
  creditCardCvc: string;
  cashReceiverName: string;
};

const EMPTY_PAYMENT_DETAILS: PaymentDetails = {
  bankAccountName: "",
  bankAccountNumber: "",
  bankBranch: "",
  creditCardNumber: "",
  creditCardExpiration: "",
  creditCardCvc: "",
  cashReceiverName: "",
};

const PAYMENT_METHOD_OPTIONS: { code: PaymentMethodCode; label: string }[] = [
  { code: "BANK_TRANSFER", label: "Bank Transfer" },
  { code: "CREDIT_CARD", label: "Credit Card" },
  { code: "CASH", label: "Cash" },
];

function normalizePaymentMethods(values: string[]): PaymentMethodCode[] {
  const normalized = values
    .map((v) => v.trim().toUpperCase().replace(/\s+/g, "_"))
    .filter(
      (v): v is PaymentMethodCode =>
        v === "BANK_TRANSFER" || v === "CREDIT_CARD" || v === "CASH",
    );
  return Array.from(new Set(normalized));
}

function parsePaymentDetails(raw?: string): PaymentDetails {
  if (!raw || raw.trim().length === 0) {
    return { ...EMPTY_PAYMENT_DETAILS };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<
      Record<keyof PaymentDetails, unknown>
    >;
    return {
      bankAccountName:
        typeof parsed.bankAccountName === "string"
          ? parsed.bankAccountName
          : "",
      bankAccountNumber:
        typeof parsed.bankAccountNumber === "string"
          ? parsed.bankAccountNumber
          : "",
      bankBranch:
        typeof parsed.bankBranch === "string" ? parsed.bankBranch : "",
      creditCardNumber:
        typeof parsed.creditCardNumber === "string"
          ? parsed.creditCardNumber
          : "",
      creditCardExpiration:
        typeof parsed.creditCardExpiration === "string"
          ? parsed.creditCardExpiration
          : "",
      creditCardCvc:
        typeof parsed.creditCardCvc === "string" ? parsed.creditCardCvc : "",
      cashReceiverName:
        typeof parsed.cashReceiverName === "string"
          ? parsed.cashReceiverName
          : "",
    };
  } catch {
    return {
      ...EMPTY_PAYMENT_DETAILS,
      bankAccountName: raw,
    };
  }
}

function stringifyPaymentDetails(details: PaymentDetails): string | undefined {
  const hasValue = Object.values(details).some((v) => v.trim().length > 0);
  if (!hasValue) return undefined;
  return JSON.stringify(details);
}

export function LeaseContractCreatePage() {
  const navigate = useNavigate();
  const { contractId: contractIdParam = "" } = useParams();
  const contractId = parseRouteId(contractIdParam);
  const isEditMode = contractId != null;
  const [searchParams] = useSearchParams();
  const customerIdFromQuery = toNumber(searchParams.get("customerId") ?? "");
  const [step, setStep] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [form, setForm] = useState<LeaseFormDataPayload>(SAMPLE_FORM);
  const [unitPickerOpen, setUnitPickerOpen] = useState(false);
  const [leasePdfBusy, setLeasePdfBusy] = useState(false);
  const [leasePreviewOpen, setLeasePreviewOpen] = useState(false);
  const [unitSearch, setUnitSearch] = useState("");
  const debouncedUnitSearch = useDebounce(unitSearch, 300);
  const createMutation = useCreateTnntLeaseContract();
  const updateMutation = useUpdateTnntLeaseContract();
  const contractQuery = useTnntLeaseContract(contractId, {
    enabled: isEditMode,
  });
  const selectedUnitId = form.premises.unitId;
  const unitsQuery = useTnntPrtyUnitsPageableSearch(
    debouncedUnitSearch,
    step === 1 || unitPickerOpen,
  );
  const unitRows = unitsQuery.data?.data ?? [];
  const selectedUnit = useMemo(
    () => unitRows.find((row) => row.id === selectedUnitId),
    [selectedUnitId, unitRows],
  );

  const customerId = useMemo(
    () => customerIdFromQuery ?? contractQuery.data?.customerId,
    [customerIdFromQuery, contractQuery.data?.customerId],
  );

  const canSubmit = useMemo(
    () =>
      customerId != null &&
      form.landlord.name.trim().length > 0 &&
      form.tenant.name.trim().length > 0 &&
      form.leaseStart.trim().length > 0 &&
      form.leaseEnd.trim().length > 0,
    [customerId, form],
  );

  const selectedPaymentMethods = useMemo(
    () => normalizePaymentMethods(form.rent.paymentMethods),
    [form.rent.paymentMethods],
  );
  const selectedPaymentMethod = selectedPaymentMethods[0] ?? "";
  const paymentDetails = useMemo(
    () => parsePaymentDetails(form.rent.bankDetails),
    [form.rent.bankDetails],
  );

  const leasePdfFilename = useMemo(() => {
    const num = contractQuery.data?.contractNumber?.trim();
    if (num) return `${num.replace(/[^\w.-]+/g, "_")}.pdf`;
    if (contractId != null) return `lease-contract-${contractId}.pdf`;
    return "lease-agreement-draft.pdf";
  }, [contractQuery.data?.contractNumber, contractId]);

  function update<K extends keyof LeaseFormDataPayload>(
    key: K,
    value: LeaseFormDataPayload[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updatePaymentMethod(method: PaymentMethodCode | "") {
    update("rent", {
      ...form.rent,
      paymentMethods: method ? [method] : [],
    });
  }

  function updatePaymentDetails(patch: Partial<PaymentDetails>) {
    const nextDetails: PaymentDetails = {
      ...paymentDetails,
      ...patch,
    };
    update("rent", {
      ...form.rent,
      bankDetails: stringifyPaymentDetails(nextDetails),
    });
  }

  useEffect(() => {
    if (!isEditMode || !contractQuery.data) {
      return;
    }
    const raw = contractQuery.data.formDataJson;
    if (!raw || raw.trim().length === 0) {
      return;
    }
    try {
      const parsed = JSON.parse(raw) as LeaseFormDataPayload;
      setForm((prev) => ({ ...prev, ...parsed }));
    } catch {
      // Keep existing defaults if persisted json is malformed.
    }
  }, [isEditMode, contractQuery.data]);

  useEffect(() => {
    if (!unitPickerOpen) {
      setUnitSearch("");
    }
  }, [unitPickerOpen]);

  async function submit(status: "DRAFT" | "PENDING_SIGNATURE" | "ACTIVE") {
    if (customerId == null) {
      setSubmitError(
        "Missing customerId in URL. Open this page from tenant profile.",
      );
      return;
    }
    setSubmitError(null);
    const nextForm: LeaseFormDataPayload = { ...form, status };
    setForm(nextForm);
    try {
      const payload = {
        customerId,
        unitId: nextForm.premises.unitId,
        agreementType:
          nextForm.premises.usePurpose === "COMMERCIAL"
            ? "COMMERCIAL"
            : "RESIDENTIAL",
        agreementDate: nextForm.agreementDate || undefined,
        leaseStartDate: nextForm.leaseStart || undefined,
        leaseEndDate: nextForm.leaseEnd || undefined,
        monthlyRent: nextForm.rent.amount,
        securityDeposit: nextForm.deposit.amount,
        currencyCode: nextForm.rent.currency,
        status,
        formData: nextForm,
      } as const;
      const saved = isEditMode
        ? await updateMutation.mutateAsync({ id: contractId!, body: payload })
        : await createMutation.mutateAsync(payload);
      navigate(`/tenants/${customerId}`, {
        replace: true,
        state: { createdContractId: saved.id },
      });
    } catch (e: unknown) {
      setSubmitError(extractApiErrorMessage(e));
    }
  }

  const leasePdfData = form as LeaseFormData;

  function handleLeasePdfPreview() {
    setLeasePreviewOpen(true);
  }

  async function handleLeasePdfDownload() {
    setLeasePdfBusy(true);
    try {
      await downloadLeasePdf(leasePdfData, leasePdfFilename);
    } catch {
      showToast.error({ title: "Could not download PDF" });
    } finally {
      setLeasePdfBusy(false);
    }
  }

  if (isEditMode && contractQuery.isPending) {
    return <p className="text-sm text-stone-500">Loading lease contract...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          to={customerId != null ? `/tenants/${customerId}` : "/tenants"}
          className="text-sm text-stone-500 hover:text-stone-700"
        >
          &larr; Back to leases
        </Link>
        <h1 className="text-2xl font-semibold text-stone-900">
          {isEditMode ? "Edit lease agreement" : "New lease agreement"}
        </h1>
        <p className="text-sm text-stone-500">
          {isEditMode
            ? "Update existing residential or commercial lease contract."
            : "Create a new residential or commercial lease contract."}
        </p>
      </div>

      {isEditMode && contractId != null && contractQuery.data?.id != null ? (
        <div className="rounded-lg border border-amber-200 bg-[#FFFDF8] p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-stone-900">
            Admin: contract status
          </h2>
          <p className="mt-1 text-xs text-stone-600">
            Draft, pending signature, active, expired, or terminated — updates
            immediately via the status API. Saving the wizard still posts the
            full contract body separately.
          </p>
          <div className="mt-3 max-w-xs">
            <LeaseContractStatusAdminSelect
              contractId={contractQuery.data.id}
              currentStatus={contractQuery.data.status}
            />
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-3 overflow-x-auto pb-1">
        {STEPS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => i <= step && setStep(i)}
            disabled={i > step}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${
              i === step
                ? "bg-[#E7AE59] text-white"
                : i < step
                  ? "bg-[#FDF6EB] text-[#8B6520]"
                  : "bg-stone-100 text-stone-400"
            }`}
          >
            {i + 1}. {s.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-5">
        {step === 0 ? (
          <div className="space-y-4">
            <h2 className="font-semibold text-stone-900">Parties</h2>
            <Field label="Agreement date">
              <Input
                type="date"
                value={form.agreementDate}
                onChange={(e) => update("agreementDate", e.target.value)}
                placeholder="Agreement date"
              />
            </Field>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Landlord type">
                <select
                  value={form.landlord.type}
                  onChange={(e) =>
                    update("landlord", {
                      ...form.landlord,
                      type: e.target
                        .value as LeaseFormDataPayload["landlord"]["type"],
                    })
                  }
                  className="h-10 w-full rounded-md border border-stone-200 px-3 text-sm"
                >
                  <option value="INDIVIDUAL">Individual</option>
                  <option value="COMPANY">Company</option>
                </select>
              </Field>
              <Field label="Tenant type">
                <select
                  value={form.tenant.type}
                  onChange={(e) =>
                    update("tenant", {
                      ...form.tenant,
                      type: e.target
                        .value as LeaseFormDataPayload["tenant"]["type"],
                    })
                  }
                  className="h-10 w-full rounded-md border border-stone-200 px-3 text-sm"
                >
                  <option value="INDIVIDUAL">Individual</option>
                  <option value="COMPANY">Company</option>
                </select>
              </Field>
            </div>
            <Field label="Landlord name" required>
              <Input
                value={form.landlord.name}
                onChange={(e) =>
                  update("landlord", { ...form.landlord, name: e.target.value })
                }
                placeholder="Landlord name"
              />
            </Field>
            <Field label="Tenant name" required>
              <Input
                value={form.tenant.name}
                onChange={(e) =>
                  update("tenant", { ...form.tenant, name: e.target.value })
                }
                placeholder="Tenant name"
              />
            </Field>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Landlord ID / Registration No.">
                <Input
                  value={form.landlord.idNumber}
                  onChange={(e) =>
                    update("landlord", {
                      ...form.landlord,
                      idNumber: e.target.value,
                    })
                  }
                  placeholder="Landlord ID number"
                />
              </Field>
              <Field label="Tenant ID / Registration No.">
                <Input
                  value={form.tenant.idNumber}
                  onChange={(e) =>
                    update("tenant", {
                      ...form.tenant,
                      idNumber: e.target.value,
                    })
                  }
                  placeholder="Tenant ID number"
                />
              </Field>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Landlord phone">
                <Input
                  value={form.landlord.phone}
                  onChange={(e) =>
                    update("landlord", {
                      ...form.landlord,
                      phone: e.target.value,
                    })
                  }
                  placeholder="Landlord phone"
                />
              </Field>
              <Field label="Tenant phone">
                <Input
                  value={form.tenant.phone}
                  onChange={(e) =>
                    update("tenant", { ...form.tenant, phone: e.target.value })
                  }
                  placeholder="Tenant phone"
                />
              </Field>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Landlord email">
                <Input
                  type="email"
                  value={form.landlord.email}
                  onChange={(e) =>
                    update("landlord", {
                      ...form.landlord,
                      email: e.target.value,
                    })
                  }
                  placeholder="Landlord email"
                />
              </Field>
              <Field label="Tenant email">
                <Input
                  type="email"
                  value={form.tenant.email}
                  onChange={(e) =>
                    update("tenant", { ...form.tenant, email: e.target.value })
                  }
                  placeholder="Tenant email"
                />
              </Field>
            </div>
            <Field label="Landlord address">
              <Textarea
                value={form.landlord.address}
                onChange={(e) =>
                  update("landlord", {
                    ...form.landlord,
                    address: e.target.value,
                  })
                }
                placeholder="Landlord address"
              />
            </Field>
            <Field label="Tenant address">
              <Textarea
                value={form.tenant.address}
                onChange={(e) =>
                  update("tenant", { ...form.tenant, address: e.target.value })
                }
                placeholder="Tenant address"
              />
            </Field>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-4">
            <h2 className="font-semibold text-stone-900">Premises</h2>
            <Field label="Unit" required>
              <Popover open={unitPickerOpen} onOpenChange={setUnitPickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={unitPickerOpen}
                    className="h-10 w-full justify-between border-stone-200 font-normal"
                  >
                    <span className="truncate text-left">
                      {selectedUnit
                        ? formatUnitLabel(selectedUnit)
                        : selectedUnitId != null
                          ? `Unit #${selectedUnitId}`
                          : "Select unit"}
                    </span>
                    <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-[var(--radix-popover-trigger-width)] p-0"
                >
                  <Command shouldFilter={false}>
                    <CommandInput
                      placeholder="Search by code or name..."
                      value={unitSearch}
                      onValueChange={setUnitSearch}
                    />
                    <CommandList>
                      <CommandEmpty>
                        {unitsQuery.isFetching && !unitsQuery.data
                          ? "Loading units..."
                          : "No units found."}
                      </CommandEmpty>
                      <CommandGroup>
                        {unitRows.map((unit) => {
                          if (unit.id == null) return null;
                          const checked = selectedUnitId === unit.id;
                          const label = formatUnitLabel(unit);
                          return (
                            <CommandItem
                              key={unit.id}
                              value={`${unit.id}-${unit.code ?? ""}-${unit.name ?? ""}`}
                              onSelect={() => {
                                update("premises", {
                                  ...form.premises,
                                  unitId: unit.id,
                                });
                                setUnitPickerOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "size-4 shrink-0",
                                  checked ? "opacity-100" : "opacity-0",
                                )}
                              />
                              <span className="truncate">{label}</span>
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </Field>
            <Field label="Possession date">
              <Input
                type="date"
                value={form.premises.possessionDate ?? ""}
                onChange={(e) =>
                  update("premises", {
                    ...form.premises,
                    possessionDate: e.target.value || undefined,
                  })
                }
              />
            </Field>
            <Field label="Use purpose">
              <select
                value={form.premises.usePurpose}
                onChange={(e) =>
                  update("premises", {
                    ...form.premises,
                    usePurpose: e.target.value as "RESIDENTIAL" | "COMMERCIAL",
                  })
                }
                className="h-10 w-full rounded-md border border-stone-200 px-3 text-sm"
              >
                <option value="RESIDENTIAL">Residential</option>
                <option value="COMMERCIAL">Commercial</option>
              </select>
            </Field>
            {form.premises.usePurpose === "COMMERCIAL" ? (
              <Field label="Commercial use details">
                <Textarea
                  value={form.premises.commercialUseDetails ?? ""}
                  onChange={(e) =>
                    update("premises", {
                      ...form.premises,
                      commercialUseDetails: e.target.value || undefined,
                    })
                  }
                  placeholder="Describe commercial activities/use"
                />
              </Field>
            ) : null}
            <Field label="Furnishing status">
              <select
                value={form.premises.furnishingStatus}
                onChange={(e) =>
                  update("premises", {
                    ...form.premises,
                    furnishingStatus: e.target
                      .value as LeaseFormDataPayload["premises"]["furnishingStatus"],
                  })
                }
                className="h-10 w-full rounded-md border border-stone-200 px-3 text-sm"
              >
                <option value="FULL">Fully furnished</option>
                <option value="PARTIAL">Partially furnished</option>
                <option value="NONE">Unfurnished</option>
              </select>
            </Field>
            <Field label="Included items / furnishing">
              <Textarea
                value={form.premises.includedItems}
                onChange={(e) =>
                  update("premises", {
                    ...form.premises,
                    includedItems: e.target.value,
                  })
                }
                placeholder="Included items / furnishing"
              />
            </Field>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <h2 className="font-semibold text-stone-900">Term & rent</h2>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Lease start date" required>
                <Input
                  type="date"
                  value={form.leaseStart}
                  onChange={(e) => update("leaseStart", e.target.value)}
                  placeholder="Lease start"
                />
              </Field>
              <Field label="Lease end date" required>
                <Input
                  type="date"
                  value={form.leaseEnd}
                  onChange={(e) => update("leaseEnd", e.target.value)}
                  placeholder="Lease end"
                />
              </Field>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Monthly rent">
                <Input
                  type="number"
                  value={form.rent.amount}
                  onChange={(e) =>
                    update("rent", {
                      ...form.rent,
                      amount: Number(e.target.value) || 0,
                    })
                  }
                  placeholder="Monthly rent"
                />
              </Field>
              <Field label="Currency">
                <select
                  value={form.rent.currency}
                  onChange={(e) =>
                    update("rent", {
                      ...form.rent,
                      currency: e.target
                        .value as LeaseFormDataPayload["rent"]["currency"],
                    })
                  }
                  className="h-10 w-full rounded-md border border-stone-200 px-3 text-sm"
                >
                  <option value="THB">THB</option>
                  <option value="USD">USD</option>
                </select>
              </Field>
            </div>
            <Field label="Payment due day (1-31)">
              <Input
                type="number"
                min={1}
                max={31}
                value={form.rent.paymentDueDay}
                onChange={(e) =>
                  update("rent", {
                    ...form.rent,
                    paymentDueDay: Number(e.target.value) || 1,
                  })
                }
                placeholder="Payment due day"
              />
            </Field>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Security deposit (months)">
                <Input
                  type="number"
                  value={form.deposit.months}
                  onChange={(e) => {
                    const months = Number(e.target.value) || 0;
                    update("deposit", {
                      months,
                      amount: months * (form.rent.amount || 0),
                    });
                  }}
                  placeholder="Deposit months"
                />
              </Field>
              <Field label="Security deposit amount">
                <Input
                  type="number"
                  value={form.deposit.amount}
                  onChange={(e) =>
                    update("deposit", {
                      ...form.deposit,
                      amount: Number(e.target.value) || 0,
                    })
                  }
                  placeholder="Security deposit amount"
                />
              </Field>
            </div>
            <Field label="Minimum lease period">
              <Input
                value={form.minimumPeriod}
                onChange={(e) => update("minimumPeriod", e.target.value)}
                placeholder="e.g. 12 months"
              />
            </Field>
            <Field label="Payment methods">
              <select
                value={selectedPaymentMethod}
                onChange={(e) =>
                  updatePaymentMethod(
                    (e.target.value as PaymentMethodCode | "") ?? "",
                  )
                }
                className="h-10 w-full rounded-md border border-stone-200 px-3 text-sm"
              >
                <option value="">Select payment method</option>
                {PAYMENT_METHOD_OPTIONS.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
            {selectedPaymentMethod === "BANK_TRANSFER" ? (
              <div className="grid gap-3 md:grid-cols-3">
                <Field label="Bank account name">
                  <Input
                    value={paymentDetails.bankAccountName}
                    onChange={(e) =>
                      updatePaymentDetails({ bankAccountName: e.target.value })
                    }
                    placeholder="Account name"
                  />
                </Field>
                <Field label="Bank account number">
                  <Input
                    value={paymentDetails.bankAccountNumber}
                    onChange={(e) =>
                      updatePaymentDetails({
                        bankAccountNumber: e.target.value,
                      })
                    }
                    placeholder="Account number"
                  />
                </Field>
                <Field label="Bank branch">
                  <Input
                    value={paymentDetails.bankBranch}
                    onChange={(e) =>
                      updatePaymentDetails({ bankBranch: e.target.value })
                    }
                    placeholder="Branch"
                  />
                </Field>
              </div>
            ) : null}
            {selectedPaymentMethod === "CREDIT_CARD" ? (
              <div className="grid gap-3 md:grid-cols-3">
                <Field label="Card number">
                  <Input
                    value={paymentDetails.creditCardNumber}
                    onChange={(e) =>
                      updatePaymentDetails({ creditCardNumber: e.target.value })
                    }
                    placeholder="Card number"
                  />
                </Field>
                <Field label="Expiration">
                  <Input
                    value={paymentDetails.creditCardExpiration}
                    onChange={(e) =>
                      updatePaymentDetails({
                        creditCardExpiration: e.target.value,
                      })
                    }
                    placeholder="MM/YY"
                  />
                </Field>
                <Field label="CVC">
                  <Input
                    value={paymentDetails.creditCardCvc}
                    onChange={(e) =>
                      updatePaymentDetails({ creditCardCvc: e.target.value })
                    }
                    placeholder="CVC"
                  />
                </Field>
              </div>
            ) : null}
            {selectedPaymentMethod === "CASH" ? (
              <Field label="Cash receiver name">
                <Input
                  value={paymentDetails.cashReceiverName}
                  onChange={(e) =>
                    updatePaymentDetails({ cashReceiverName: e.target.value })
                  }
                  placeholder="Person receiving cash"
                />
              </Field>
            ) : null}
            <Field label="Utilities included">
              <Textarea
                value={formatLines(form.utilitiesIncluded)}
                onChange={(e) =>
                  update("utilitiesIncluded", parseLines(e.target.value))
                }
                placeholder="Write utilities included"
              />
            </Field>
            <Field label="Additional charges">
              <div className="space-y-3">
                {form.additionalCharges.map((charge, index) => (
                  <div
                    key={`charge-${index}`}
                    className="grid gap-2 md:grid-cols-[1fr_160px_auto]"
                  >
                    <Input
                      value={charge.label}
                      onChange={(e) => {
                        const next = [...form.additionalCharges];
                        next[index] = { ...next[index], label: e.target.value };
                        update("additionalCharges", next);
                      }}
                      placeholder="Charge label"
                    />
                    <Input
                      type="number"
                      value={charge.amount}
                      onChange={(e) => {
                        const next = [...form.additionalCharges];
                        next[index] = {
                          ...next[index],
                          amount: Number(e.target.value) || 0,
                        };
                        update("additionalCharges", next);
                      }}
                      placeholder="Amount"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const next = form.additionalCharges.filter(
                          (_, i) => i !== index,
                        );
                        update("additionalCharges", next);
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    update("additionalCharges", [
                      ...form.additionalCharges,
                      { label: "", amount: 0 },
                    ])
                  }
                >
                  Add more charge
                </Button>
              </div>
            </Field>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            <h2 className="font-semibold text-stone-900">
              Rules & responsibilities
            </h2>
            <Field label="Additional restrictions">
              <Textarea
                value={form.additionalRestrictions}
                onChange={(e) =>
                  update("additionalRestrictions", e.target.value)
                }
                placeholder="Additional restrictions"
              />
            </Field>
            <Field label="Tenant responsibilities">
              <Textarea
                value={form.tenantResponsibilities}
                onChange={(e) =>
                  update("tenantResponsibilities", e.target.value)
                }
                placeholder="Tenant responsibilities"
              />
            </Field>
            <Field label="Landlord responsibilities">
              <Textarea
                value={form.landlordResponsibilities}
                onChange={(e) =>
                  update("landlordResponsibilities", e.target.value)
                }
                placeholder="Landlord responsibilities"
              />
            </Field>
            <Field label="Approved alterations">
              <Textarea
                value={form.approvedAlterations}
                onChange={(e) => update("approvedAlterations", e.target.value)}
                placeholder="Approved alterations (if any)"
              />
            </Field>
            <Field label="Facilities included (one per line)">
              <Textarea
                value={formatLines(form.facilitiesIncluded)}
                onChange={(e) =>
                  update("facilitiesIncluded", parseLines(e.target.value))
                }
                placeholder={"Meeting room\nParking\nGym"}
              />
            </Field>
            <Field label="Facility notes">
              <Textarea
                value={form.facilityNotes}
                onChange={(e) => update("facilityNotes", e.target.value)}
                placeholder="Any conditions for facility usage"
              />
            </Field>
            <Field label="Maximum occupants">
              <Input
                type="number"
                min={1}
                value={form.maxOccupants}
                onChange={(e) =>
                  update("maxOccupants", Number(e.target.value) || 1)
                }
                placeholder="Maximum occupants"
              />
            </Field>
            <Field label="Occupants (one per line: name | relationship)">
              <Textarea
                value={formatOccupants(form.occupantNames)}
                onChange={(e) =>
                  update("occupantNames", parseOccupants(e.target.value))
                }
                placeholder={"John Doe | Spouse\nJane Doe | Child"}
              />
            </Field>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="space-y-4">
            <h2 className="font-semibold text-stone-900">
              Termination & renewal
            </h2>
            <Field label="Notice period (days)">
              <Input
                type="number"
                value={form.noticePeriod.value}
                onChange={(e) =>
                  update("noticePeriod", {
                    ...form.noticePeriod,
                    value: Number(e.target.value) || 0,
                  })
                }
                placeholder="Notice period value"
              />
            </Field>
            <Field label="Notice period unit">
              <select
                value={form.noticePeriod.unit}
                onChange={(e) =>
                  update("noticePeriod", {
                    ...form.noticePeriod,
                    unit: e.target
                      .value as LeaseFormDataPayload["noticePeriod"]["unit"],
                  })
                }
                className="h-10 w-full rounded-md border border-stone-200 px-3 text-sm"
              >
                <option value="DAYS">Days</option>
                <option value="WEEKS">Weeks</option>
                <option value="MONTHS">Months</option>
              </select>
            </Field>
            <Field label="Early termination conditions">
              <Textarea
                value={form.earlyTerminationConditions}
                onChange={(e) =>
                  update("earlyTerminationConditions", e.target.value)
                }
                placeholder="Early termination conditions"
              />
            </Field>
            <Field label="Deposit return days">
              <Input
                type="number"
                value={form.depositReturnDays}
                onChange={(e) =>
                  update("depositReturnDays", Number(e.target.value) || 0)
                }
                placeholder="Deposit return days"
              />
            </Field>
            <Field label="Additional move-out conditions">
              <Textarea
                value={form.additionalMoveOutConditions}
                onChange={(e) =>
                  update("additionalMoveOutConditions", e.target.value)
                }
                placeholder="Move-out conditions"
              />
            </Field>
            <Field label="Deposit usable for (one per line)">
              <Textarea
                value={formatLines(form.depositUsableFor)}
                onChange={(e) =>
                  update("depositUsableFor", parseLines(e.target.value))
                }
                placeholder={"Unpaid rent\nDamages beyond wear and tear"}
              />
            </Field>
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Late fee type">
                <select
                  value={form.latePayment.feeType}
                  onChange={(e) =>
                    update("latePayment", {
                      ...form.latePayment,
                      feeType: e.target
                        .value as LeaseFormDataPayload["latePayment"]["feeType"],
                    })
                  }
                  className="h-10 w-full rounded-md border border-stone-200 px-3 text-sm"
                >
                  <option value="FIXED">Fixed</option>
                  <option value="PERCENTAGE">Percentage</option>
                </select>
              </Field>
              <Field label="Late fee value">
                <Input
                  type="number"
                  value={form.latePayment.feeValue}
                  onChange={(e) =>
                    update("latePayment", {
                      ...form.latePayment,
                      feeValue: Number(e.target.value) || 0,
                    })
                  }
                  placeholder="Late fee value"
                />
              </Field>
              <Field label="Late grace period (days)">
                <Input
                  type="number"
                  value={form.latePayment.gracePeriodDays}
                  onChange={(e) =>
                    update("latePayment", {
                      ...form.latePayment,
                      gracePeriodDays: Number(e.target.value) || 0,
                    })
                  }
                  placeholder="Grace period days"
                />
              </Field>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Settlement deadline value">
                <Input
                  type="number"
                  value={form.settlementDeadline.value}
                  onChange={(e) =>
                    update("settlementDeadline", {
                      ...form.settlementDeadline,
                      value: Number(e.target.value) || 0,
                    })
                  }
                  placeholder="Settlement deadline"
                />
              </Field>
              <Field label="Settlement deadline unit">
                <select
                  value={form.settlementDeadline.unit}
                  onChange={(e) =>
                    update("settlementDeadline", {
                      ...form.settlementDeadline,
                      unit: e.target
                        .value as LeaseFormDataPayload["settlementDeadline"]["unit"],
                    })
                  }
                  className="h-10 w-full rounded-md border border-stone-200 px-3 text-sm"
                >
                  <option value="DAYS">Days</option>
                  <option value="WEEKS">Weeks</option>
                  <option value="MONTHS">Months</option>
                </select>
              </Field>
            </div>
          </div>
        ) : null}

        {step === 5 ? (
          <div className="space-y-4">
            <h2 className="font-semibold text-stone-900">Legal & review</h2>
            <Field label="Liability clauses">
              <Textarea
                value={form.liabilityClauses}
                onChange={(e) => update("liabilityClauses", e.target.value)}
                placeholder="Liability clauses"
              />
            </Field>
            <Field label="General provisions">
              <Textarea
                value={form.generalProvisions}
                onChange={(e) => update("generalProvisions", e.target.value)}
                placeholder="General provisions"
              />
            </Field>
            <Field label="Renewal type">
              <select
                value={form.renewal.type}
                onChange={(e) =>
                  update("renewal", {
                    ...form.renewal,
                    type: e.target
                      .value as LeaseFormDataPayload["renewal"]["type"],
                  })
                }
                className="h-10 w-full rounded-md border border-stone-200 px-3 text-sm"
              >
                <option value="NONE">No renewal</option>
                <option value="MANUAL">Manual renewal</option>
                <option value="AUTOMATIC">Automatic renewal</option>
              </select>
            </Field>
            {form.renewal.type !== "NONE" ? (
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Renewal notice months">
                  <Input
                    type="number"
                    min={0}
                    value={form.renewal.noticeMonths ?? ""}
                    onChange={(e) =>
                      update("renewal", {
                        ...form.renewal,
                        noticeMonths: toNumber(e.target.value),
                      })
                    }
                    placeholder="e.g. 1"
                  />
                </Field>
                <Field label="Renewal terms">
                  <Input
                    value={form.renewal.terms ?? ""}
                    onChange={(e) =>
                      update("renewal", {
                        ...form.renewal,
                        terms: e.target.value || undefined,
                      })
                    }
                    placeholder="Renewal terms"
                  />
                </Field>
              </div>
            ) : null}
            <Field label="Signature method">
              <select
                value={form.signatureMethod}
                onChange={(e) =>
                  update(
                    "signatureMethod",
                    e.target.value as LeaseFormDataPayload["signatureMethod"],
                  )
                }
                className="h-10 w-full rounded-md border border-stone-200 px-3 text-sm"
              >
                <option value="LATER">Sign later</option>
                <option value="IN_PERSON">In person</option>
                <option value="DIGITAL">Digital</option>
              </select>
            </Field>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Landlord signature date">
                <Input
                  type="date"
                  value={form.landlordSignatureDate ?? ""}
                  onChange={(e) =>
                    update("landlordSignatureDate", e.target.value || undefined)
                  }
                />
              </Field>
              <Field label="Tenant signature date">
                <Input
                  type="date"
                  value={form.tenantSignatureDate ?? ""}
                  onChange={(e) =>
                    update("tenantSignatureDate", e.target.value || undefined)
                  }
                />
              </Field>
            </div>
          </div>
        ) : null}
      </div>

      {submitError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {submitError}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void submit("DRAFT")}
            disabled={
              createMutation.isPending ||
              updateMutation.isPending ||
              customerId == null
            }
          >
            {isEditMode ? "Update draft" : "Save as draft"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="gap-1.5"
            disabled={
              leasePdfBusy ||
              createMutation.isPending ||
              updateMutation.isPending ||
              customerId == null
            }
            onClick={handleLeasePdfPreview}
          >
            <Eye className="size-4" aria-hidden />
            Preview
          </Button>
          <Button
            type="button"
            variant="outline"
            className="gap-1.5"
            disabled={
              leasePdfBusy ||
              createMutation.isPending ||
              updateMutation.isPending ||
              customerId == null
            }
            onClick={() => void handleLeasePdfDownload()}
          >
            <Download className="size-4" aria-hidden />
            Download PDF
          </Button>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
          >
            Previous
          </Button>
          {step < STEPS.length - 1 ? (
            <Button
              type="button"
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
            >
              Next
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => void submit("PENDING_SIGNATURE")}
              disabled={
                createMutation.isPending ||
                updateMutation.isPending ||
                !canSubmit
              }
            >
              {isEditMode ? "Update lease" : "Create lease"}
            </Button>
          )}
        </div>
      </div>

      <LeaseAgreementPreviewDialog
        open={leasePreviewOpen}
        onOpenChange={setLeasePreviewOpen}
        data={leasePdfData}
        downloadFileName={leasePdfFilename}
      />
    </div>
  );
}
