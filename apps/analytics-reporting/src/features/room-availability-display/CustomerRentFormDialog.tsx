import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  RichTextAnswerDisplay,
  RichTextWorkspaceSheet,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  showToast,
  TaxInvoiceInteractiveEditor,
  type TaxInvoiceFullData,
  type TaxInvoiceLineItem,
  computeTaxInvoiceTotals,
  cn,
} from "@repo/ui";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Calculator,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  FileCode2,
  FileText,
  Landmark,
  LayoutTemplate,
  ListOrdered,
  Maximize2,
  PenLine,
  Plus,
  Scale,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Wrench,
} from "lucide-react";
import {
  CustomerIdentificationSection,
  type CustomerIdentificationMode,
  type WalkInCustomerData,
  type MockLilyUser,
} from "./CustomerIdentificationSection";
import {
  generateSecurePassword,
  generateDefaultUsername,
} from "./walk-in-customer.utils";
import {
  calculateContractEndDate,
  SERVICE_CONTRACT_TERM_OPTIONS,
  serviceContractTermLabel,
  buildContractMentionVariables,
} from "@repo/contract";
import type { FloorPlanRoom } from "./floor-plan-rooms";

export interface CustomerRentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unit: FloorPlanRoom | null;
  initialDate?: string;
  onSuccess?: () => void;
}

export type MaintenanceFeeRow = {
  id: string;
  category: string;
  customerPercentage: number;
  ownerPercentage: number;
  notes?: string;
};

const DEFAULT_MAINTENANCE_CATEGORIES = [
  "Plumbing & Sanitation",
  "HVAC & Air Conditioning",
  "Electrical & Lighting",
  "Carpentry & Interior Fixtures",
  "Janitorial & Deep Cleaning",
  "General Repairs",
];

const BILLING_CYCLE_OPTIONS = [
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "SEMI_ANNUALLY", label: "Semi-Annually" },
  { value: "ANNUALLY", label: "Annually" },
  { value: "CUSTOM", label: "Custom Milestones" },
];

const EXTENDED_TERM_OPTIONS = [
  { value: 1, label: "1 month" },
  { value: 2, label: "2 months" },
  { value: 3, label: "3 months" },
  { value: 6, label: "6 months" },
  { value: 12, label: "12 months / 1 year" },
  { value: 24, label: "24 months / 2 years" },
  { value: 36, label: "36 months / 3 years" },
];

const TEMPLATE_OPTIONS = [
  {
    value: "OFFICIAL_RENTAL_CONTRACT",
    label: "Official Rental Service Contract Template",
  },
  {
    value: "COWORKING_SHARED_WORKSPACE",
    label: "Coworking & Shared Workspace Agreement",
  },
  {
    value: "COMMERCIAL_OFFICE_LEASE",
    label: "Commercial Property & Office Lease Template",
  },
  {
    value: "HOLDING_DEPOSIT_RESERVATION",
    label: "Holding Deposit & Tenancy Escrow Agreement",
  },
  {
    value: "NO_TEMPLATE",
    label: "No additional form template (Skip)",
  },
];

function formatCurrencyThb(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(amount)) return "—";
  try {
    return new Intl.NumberFormat("en-TH", {
      style: "currency",
      currency: "THB",
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `THB ${amount.toLocaleString()}`;
  }
}

function formatNumberThb(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(amount)) return "0.00";
  return new Intl.NumberFormat("en-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatToDmyDate(dateInput: string | Date = new Date()): string {
  try {
    if (typeof dateInput === "string" && dateInput.includes("-")) {
      const [y, m, d] = dateInput.split("-").map(Number);
      if (y && m && d) {
        return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
      }
    }
    const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    if (isNaN(d.getTime())) {
      const today = new Date();
      return `${String(today.getDate()).padStart(2, "0")}/${String(today.getMonth() + 1).padStart(2, "0")}/${today.getFullYear()}`;
    }
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = String(d.getFullYear());
    return `${dd}/${mm}/${yyyy}`;
  } catch {
    return "25/09/2026";
  }
}

function formatLongReadableDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function CustomerRentFormDialog({
  open,
  onOpenChange,
  unit,
  initialDate,
  onSuccess,
}: CustomerRentFormDialogProps) {
  // Wizard Step: 1 = Rent Details, 2 = Contract Terms & Agreement, 3 = Additional Template, 4 = Invoice
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Customer Section State
  const [customerMode, setCustomerMode] = useState<CustomerIdentificationMode>("SEARCH");
  const [selectedUser, setSelectedUser] = useState<MockLilyUser | null>(null);
  const [walkInData, setWalkInData] = useState<WalkInCustomerData>({
    customerType: "INDIVIDUAL",
    name: "",
    email: "",
    username: "",
    password: generateSecurePassword(),
    phone: "",
  });

  // Step 1 Dates & Duration
  const defaultStartDate = initialDate || new Date().toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [durationMonths, setDurationMonths] = useState<number>(12);
  const [endDate, setEndDate] = useState(() => calculateContractEndDate(defaultStartDate, 12));

  // Step 2 Active Tab: "RENT_NOW" | "HOLD_DEPOSIT"
  const [activeTab, setActiveTab] = useState<"RENT_NOW" | "HOLD_DEPOSIT">("RENT_NOW");

  // Step 2: Rent Now Tab Values
  const defaultRent = unit?.pricePerMonth ?? 19560;
  const [contractTermMonths, setContractTermMonths] = useState<number>(12);
  const [cancellationNoticeDays, setCancellationNoticeDays] = useState<number>(30);
  const [billingCycle, setBillingCycle] = useState<string>("MONTHLY");
  const [paymentDueDay, setPaymentDueDay] = useState<number>(1);
  const [agreedRentAmount, setAgreedRentAmount] = useState<number | string>(defaultRent);
  const [securityDeposit, setSecurityDeposit] = useState<number | string>(defaultRent * 2);
  const [maintenanceFees, setMaintenanceFees] = useState<MaintenanceFeeRow[]>([]);

  // Step 2: Hold Deposit Tab Values
  const [holdMonthlyRent, setHoldMonthlyRent] = useState<number | string>(defaultRent);
  const [holdCalcBasis, setHoldCalcBasis] = useState<"FIXED" | "PERCENTAGE" | "DAILY_RATE">("FIXED");
  const [holdFixedDeposit, setHoldFixedDeposit] = useState<number | string>(defaultRent);
  const [holdPercentageRate, setHoldPercentageRate] = useState<number | string>(100);
  const [holdDailyRateDays, setHoldDailyRateDays] = useState<number | string>(30);
  const [holdStartDate, setHoldStartDate] = useState(defaultStartDate);
  const [holdEndDate, setHoldEndDate] = useState(() => {
    const d = new Date(defaultStartDate);
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [paymentMethod, setPaymentMethod] = useState<string>("BANK_TRANSFER");
  const [bankName, setBankName] = useState("Siam Commercial Bank (SCB)");
  const [bankAccountName, setBankAccountName] = useState("ZenicHub Co., Ltd.");
  const [bankAccountNo, setBankAccountNo] = useState("045-2-98421-9");
  const [transferDate, setTransferDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [transferReference, setTransferReference] = useState("");
  const [applyOnSign, setApplyOnSign] = useState<string>("FIRST_MONTH_RENT");
  const [applyOnSignOther, setApplyOnSignOther] = useState("");

  // Hold Deposit Legal Defaults
  const [reminderDays, setReminderDays] = useState<number>(3);
  const [refundBusinessDays, setRefundBusinessDays] = useState<number>(5);
  const [disputeDays, setDisputeDays] = useState<number>(30);
  const [maxExtensions, setMaxExtensions] = useState<number>(2);

  // Step 3: Template Selection & Additional Form Answers
  const [selectedTemplate, setSelectedTemplate] = useState<string>("OFFICIAL_RENTAL_CONTRACT");
  const [customDocumentText, setCustomDocumentText] = useState<string>("");
  const [isDocumentEdited, setIsDocumentEdited] = useState(false);
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [tempWorkspaceText, setTempWorkspaceText] = useState<string>("");

  // Step 4: Invoice Section State - Full interactive data structure matching Billing & Payment
  const [invoiceData, setInvoiceData] = useState<TaxInvoiceFullData>(() => ({
    seller: {
      companyName: "ZenicHub Co., Ltd.",
      taxId: "0105567015789",
      address: "170/72 Ocean Tower 1, 23rd Floor, New Ratchadaphisek Rd., Khlong Toei, Khlong Toei, Bangkok 10110 Thailand",
      phone: "022612430",
      email: "billing@zenichub.com",
      signatoryName: "นายสมชาย ใจดี",
      signatoryNameEn: "Somchai Jaidee",
    },
    customer: {
      name: "Walk-in Customer",
      taxId: "",
      phone: "+66 81 234 5678",
      address: "198 Sukhumvit Soi 21, Asoke, Bangkok",
    },
    document: {
      documentTitleTh: "ใบกำกับภาษี / Tax invoice",
      documentTitleEn: "Tax invoice",
      documentDate: formatToDmyDate(defaultStartDate),
      taxInvoiceNumber: "RC-202609-048",
      dueDate: formatToDmyDate(defaultStartDate),
      documentLabel: "Original tax invoice / Receipt",
      linkedBookingReference: "RC-202609-048",
    },
    items: [
      {
        id: "line-rent-1",
        no: 1,
        description: "Agreed rental payment",
        descriptionDetails: "Rental contract #48, Monthly",
        note: "Standard monthly rental payment terms",
        referenceInvoice: "RC-202609-048",
        quantity: 1,
        unit: "month",
        unitPrice: 19560,
        amount: 19560,
      },
    ],
    discountKind: "fixed",
    discount: 0,
    discountPercentage: 0,
    vatEnabled: "yes",
    vatPercent: 7,
    subtotal: 19560,
    beforeVat: 19560,
    vatAmount: 1369.2,
    grandTotal: 20929.2,
    remarks: {
      withholdingTaxNoteTh: "หักภาษี ณ ที่จ่าย 3% ตามมาตราที่เกี่ยวข้อง",
      withholdingTaxNoteEn: "Withholding tax 3% per applicable Section",
      paymentInstructionTh: "ชำระภายใน 15 วันนับจากวันที่ในใบกำกับภาษี",
      bankAccountDetails: "Bank name, branch, account name, account number (replace with your registered details)",
    },
    signatures: {
      customerDate: formatToDmyDate(defaultStartDate),
      accountantDate: formatToDmyDate(defaultStartDate),
      approvedByDate: formatToDmyDate(defaultStartDate),
    },
    templateRevision: "22-12-17",
  }));

  // Sync state on open / unit change
  useEffect(() => {
    if (!open) return;
    setStep(1);
    setActiveTab("RENT_NOW");
    const sDate = initialDate?.trim() || new Date().toISOString().slice(0, 10);
    setStartDate(sDate);
    setDurationMonths(12);
    setEndDate(calculateContractEndDate(sDate, 12));
    const rent = unit?.pricePerMonth ?? 19560;
    setAgreedRentAmount(rent);
    setSecurityDeposit(rent * 2);
    setHoldMonthlyRent(rent);
    setHoldFixedDeposit(rent);
    setHoldStartDate(sDate);
    const holdEnd = new Date(sDate);
    holdEnd.setDate(holdEnd.getDate() + 14);
    setHoldEndDate(holdEnd.toISOString().slice(0, 10));
    setTransferReference(`TRF-${Math.floor(100000 + Math.random() * 900000)}`);
    setSelectedTemplate("OFFICIAL_RENTAL_CONTRACT");
    setIsDocumentEdited(false);
    setWorkspaceModalOpen(false);
    setTempWorkspaceText("");

    // Initialize Invoice values
    const formattedDmy = formatToDmyDate(sDate);
    const d = new Date();
    const ym = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}`;
    const codeNum = unit?.code ? unit.code.replace(/\D/g, "").slice(-3).padStart(3, "0") : "048";
    const invNo = `RC-${ym}-${codeNum || "048"}`;

    setInvoiceData((prev) => ({
      ...prev,
      document: {
        ...prev.document,
        documentDate: formattedDmy,
        dueDate: formattedDmy,
        taxInvoiceNumber: invNo,
        linkedBookingReference: invNo,
      },
      signatures: {
        ...prev.signatures,
        customerDate: formattedDmy,
        accountantDate: formattedDmy,
        approvedByDate: formattedDmy,
      },
    }));
  }, [open, initialDate, unit]);

  // Recalculate end date whenever start date or duration changes
  useEffect(() => {
    if (!startDate) return;
    const computed = calculateContractEndDate(startDate, durationMonths);
    if (computed) {
      setEndDate(computed);
    }
  }, [startDate, durationMonths]);

  // Keep Step 2 contract term in sync with Step 1 duration
  useEffect(() => {
    setContractTermMonths(durationMonths);
  }, [durationMonths]);

  // Customer display name helper
  const customerDisplayName = useMemo(() => {
    if (selectedUser) {
      const parts = [selectedUser.firstName, selectedUser.lastName].filter(Boolean);
      return parts.length > 0 ? parts.join(" ") : selectedUser.username || `User #${selectedUser.id}`;
    }
    return walkInData.name || "Customer User";
  }, [selectedUser, walkInData.name]);

  const customerEmail = useMemo(() => {
    return selectedUser?.email || walkInData.email || "customer@example.com";
  }, [selectedUser, walkInData.email]);

  const customerPhone = useMemo(() => {
    return walkInData.phone || "+66 81 234 5678";
  }, [walkInData.phone]);

  const unitFloorLabel = useMemo(() => {
    if (!unit) return "23rd Floor";
    return unit.code?.includes("-") ? `Floor ${unit.code.split("-")[0]}` : "23rd Floor";
  }, [unit]);

  // Compute calculated deposit amount for holding deposit
  const calculatedDepositValue = useMemo(() => {
    const rentNum = Number(holdMonthlyRent) || 0;
    if (holdCalcBasis === "FIXED") {
      return Number(holdFixedDeposit) || 0;
    }
    if (holdCalcBasis === "PERCENTAGE") {
      const pct = Number(holdPercentageRate) || 0;
      return (rentNum * pct) / 100;
    }
    if (holdCalcBasis === "DAILY_RATE") {
      const days = Number(holdDailyRateDays) || 0;
      const dailyRate = rentNum > 0 ? rentNum / 30 : 0;
      return Math.round(dailyRate * days);
    }
    return rentNum;
  }, [holdMonthlyRent, holdCalcBasis, holdFixedDeposit, holdPercentageRate, holdDailyRateDays]);

  // Default Template Text Generator based on form values
  const defaultDocumentContent = useMemo(() => {
    const agreementDateStr = formatLongReadableDate(startDate);
    const agreementRef = `CTR-2026-${unit?.code || "08842"}`;
    const unitNameCode = `${unit?.code || unit?.name || "23-202"}`;
    const rentFormatted = typeof agreedRentAmount === "number" ? agreedRentAmount.toLocaleString() : agreedRentAmount;
    const depositFormatted = typeof securityDeposit === "number" ? securityDeposit.toLocaleString() : securityDeposit;
    const startStr = formatLongReadableDate(startDate);
    const endStr = formatLongReadableDate(endDate);

    if (selectedTemplate === "COWORKING_SHARED_WORKSPACE") {
      return `<p>Collectively referred to as &ldquo;Parties&rdquo;.</p>
<h2>1. Facilities and Services</h2>
<p>Service Provider hereby grants Client membership to use the shared workspace (Hot Desk) located at 170/72, Ocean Tower 1, 23rd floor, Rachadaphisek Rd, Klongtoei, Bangkok 10110 (&ldquo;Facilities and Services&rdquo;). The Facilities and Services include access to common work areas, shared amenities, and other services as specified in this agreement.</p>
<h2>2. Term</h2>
<p>The membership shall commence on [Start Date, e.g., &ldquo;${formatLongReadableDate(startDate)}&rdquo;] and shall continue until [End Date, e.g., &ldquo;${formatLongReadableDate(endDate)}&rdquo;] (&ldquo;Initial Term&rdquo;).</p>
<p><strong>Automatic Renewal:</strong><br/>If neither Party provides written notice of termination at least ${cancellationNoticeDays} days prior to the expiration of the Initial Term, this Agreement shall automatically renew for successive periods of [Specify period, e.g., &ldquo;1 month&rdquo; or &ldquo;6 months&rdquo;] under the same terms and conditions, unless either Party notifies the other of non-renewal.</p>
<p><strong>Membership Fee Adjustment Upon Renewal:</strong><br/>During renewal periods, the Service Provider may notify the Client of a revised membership fee amount at least 30 days prior to the renewal date. Continuing to use the Facilities and Services after receiving such notice shall constitute acceptance of the new membership fee terms.</p>
<h2>3. Membership Fee</h2>
<p>Client shall pay a monthly membership fee of [Amount, e.g., &ldquo;THB ${rentFormatted}&rdquo;] (&ldquo;Membership Fee&rdquo;) exclusive of 7% VAT, payable in advance on or before the ${paymentDueDay}th day of each month.</p>`;
    }

    if (selectedTemplate === "COMMERCIAL_OFFICE_LEASE") {
      return `<h2>COMMERCIAL PROPERTY &amp; OFFICE LEASE AGREEMENT</h2>
<p><strong>Agreement date:</strong> ${agreementDateStr}<br/><strong>Agreement reference:</strong> ${agreementRef}</p>
<p>This Commercial Lease Agreement (&ldquo;<strong>Agreement</strong>&rdquo;) is made between:</p>
<p><strong>Landlord / Service provider</strong><br/>Name: ZenicHub Co., Ltd.<br/>Address: Ocean Tower 1, Central Asoke, Bangkok 10110<br/>Tax ID (if applicable): 0105562098421<br/>Contact: +66 2 088 9000 &middot; contact@zenichub.co.th</p>
<p><strong>Tenant / Customer</strong><br/>Name: ${customerDisplayName}<br/>Address: 198 Sukhumvit Soi 21, Asoke, Bangkok<br/>Tax ID / ID number: ${selectedUser ? `USER-${selectedUser.id}` : "N/A"}<br/>Contact: ${customerPhone} &middot; ${customerEmail}</p>
<h2>1. Demised Premises</h2>
<p>The Landlord agrees to lease the following premises (&ldquo;<strong>Premises</strong>&rdquo;):<br/><strong>Project / building:</strong> Ocean Tower 1 &middot; ZenicHub Central<br/><strong>Floor:</strong> ${unitFloorLabel}<br/><strong>Unit:</strong> ${unitNameCode}<br/><strong>Approx. area:</strong> 42.0 sq.m.<br/><strong>Use:</strong> Dedicated Commercial &amp; Corporate Workspace<br/><strong>Handover / possession date:</strong> ${startStr}</p>
<h2>2. Commercial Terms</h2>
<p><strong>Monthly Base Rent:</strong> THB ${rentFormatted} / month<br/><strong>Billing Frequency:</strong> ${billingCycle}<br/><strong>Payment Due:</strong> On or before Day ${paymentDueDay} of each month<br/><strong>Security Deposit:</strong> THB ${depositFormatted}<br/><strong>Lease Duration:</strong> ${durationMonths} Months (${startStr} to ${endStr})<br/><strong>Cancellation Notice Period:</strong> ${cancellationNoticeDays} days</p>`;
    }

    if (selectedTemplate === "HOLDING_DEPOSIT_RESERVATION") {
      return `<h2>HOLDING DEPOSIT &amp; RESERVATION AGREEMENT</h2>
<p><strong>Agreement date:</strong> ${agreementDateStr}<br/><strong>Agreement reference:</strong> HD-${agreementRef}</p>
<p>This Holding Deposit Agreement (&ldquo;<strong>Agreement</strong>&rdquo;) is made between:</p>
<p><strong>Landlord / Service provider</strong><br/>Name: ZenicHub Co., Ltd.<br/>Address: Ocean Tower 1, Central Asoke, Bangkok 10110<br/>Contact: +66 2 088 9000 &middot; contact@zenichub.co.th</p>
<p><strong>Prospective Tenant / Customer</strong><br/>Name: ${customerDisplayName}<br/>Email: ${customerEmail}<br/>Phone: ${customerPhone}</p>
<h2>1. Reserved Unit Details</h2>
<p><strong>Unit:</strong> ${unitNameCode} (${unitFloorLabel})<br/><strong>Building:</strong> Ocean Tower 1<br/><strong>Hold Period:</strong> ${formatLongReadableDate(holdStartDate)} to ${formatLongReadableDate(holdEndDate)}</p>
<h2>2. Holding Deposit Terms</h2>
<p><strong>Holding Deposit Amount:</strong> THB ${formatCurrencyThb(calculatedDepositValue)}<br/><strong>Payment Method:</strong> ${paymentMethod.replace("_", " ")}<br/><strong>Bank Account:</strong> ${bankName} (${bankAccountNo})<br/><strong>Upon Signing Service Contract:</strong> ${applyOnSign.replaceAll("_", " ")}</p>`;
    }

    // Default: OFFICIAL_RENTAL_CONTRACT (Matching Photo 7)
    return `<h2>OFFICE RENTAL SERVICE AGREEMENT</h2>
<p><strong>Agreement date:</strong> ${agreementDateStr}<br/><strong>Agreement reference:</strong> ${agreementRef}</p>
<p>This Office Rental Service Agreement (&ldquo;<strong>Agreement</strong>&rdquo;) is made between:</p>
<p><strong>Landlord / Service provider</strong><br/>Name: ZenicHub Co., Ltd.<br/>Address: Ocean Tower 1, Central Asoke, Bangkok 10110<br/>Tax ID (if applicable): 0105562098421<br/>Contact: +66 2 088 9000 &middot; contact@zenichub.co.th</p>
<p><strong>Tenant / Customer</strong><br/>Name: ${customerDisplayName}<br/>Address: 198 Sukhumvit Soi 21, Asoke, Bangkok<br/>ID / registration no.: ${selectedUser ? `USER-${selectedUser.id}` : "N/A"}<br/>Contact: ${customerPhone} &middot; ${customerEmail}</p>
<h2>1. Premises</h2>
<p>The Landlord agrees to provide the <strong>Office Rental Service</strong> for exclusive business use of the following premises (&ldquo;<strong>Premises</strong>&rdquo;):</p>
<p><strong>ItemDetails</strong><br/><strong>Project / building:</strong> Ocean Tower 1 &middot; ZenicHub<br/><strong>Floor:</strong> ${unitFloorLabel}<br/><strong>Unit:</strong> ${unitNameCode}<br/><strong>Approx. area:</strong> 38.5 sq.m.<br/><strong>Use:</strong> Office / commercial business use only<br/><strong>Handover / possession date:</strong> ${startStr}</p>
<p>Shared areas (lobby, lifts, carpark, etc.) may be used according to building rules and management policies.</p>`;
  }, [
    selectedTemplate,
    startDate,
    endDate,
    unit,
    agreedRentAmount,
    securityDeposit,
    billingCycle,
    paymentDueDay,
    durationMonths,
    cancellationNoticeDays,
    customerDisplayName,
    customerEmail,
    customerPhone,
    unitFloorLabel,
    holdStartDate,
    holdEndDate,
    calculatedDepositValue,
    paymentMethod,
    bankName,
    bankAccountNo,
    applyOnSign,
    selectedUser,
  ]);

  // Mention Variables for TipTap @-picker
  const mentionVariables = useMemo(() => {
    return buildContractMentionVariables({
      customer: selectedUser
        ? {
            firstName: selectedUser.firstName,
            lastName: selectedUser.lastName,
            email: selectedUser.email,
            username: selectedUser.username,
          }
        : {
            firstName: walkInData.name.split(" ")[0] || walkInData.name,
            lastName: walkInData.name.split(" ").slice(1).join(" ") || undefined,
            email: walkInData.email,
            username: walkInData.username,
          },
      contractStartDate: startDate,
      contractEndDate: endDate,
      invoiceDueDayOfMonth: paymentDueDay,
      cancellationNoticePeriod: cancellationNoticeDays,
      agreedPaymentAmountThb:
        typeof agreedRentAmount === "number" ? agreedRentAmount : Number(agreedRentAmount) || 0,
      billingCycle: billingCycle,
      propertyEntityType: "COMMERCIAL_UNIT",
      unit: {
        name: unit?.name,
        code: unit?.code,
        pricePerMonth: unit?.pricePerMonth,
        floorDisplayName: unitFloorLabel,
      },
    });
  }, [
    selectedUser,
    walkInData,
    startDate,
    endDate,
    paymentDueDay,
    cancellationNoticeDays,
    agreedRentAmount,
    billingCycle,
    unit,
    unitFloorLabel,
  ]);

  // PDF Preview config for RichTextWorkspaceSheet
  const pdfPreviewConfig = useMemo(
    () => ({
      fetchPreviewPdf: async (draftHtml: string) => {
        const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Rental Contract Draft Preview</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #1c1917; line-height: 1.6; }
    h2 { font-size: 1.25rem; font-weight: bold; margin-top: 1.5rem; margin-bottom: 0.5rem; color: #0c0a09; }
    p { margin-bottom: 0.75rem; font-size: 0.875rem; }
    strong { font-weight: 600; }
  </style>
</head>
<body>
  ${draftHtml}
</body>
</html>`;
        return new Blob([fullHtml], { type: "text/html" });
      },
    }),
    [],
  );

  // Sync document content when template changes unless manually edited
  useEffect(() => {
    if (!isDocumentEdited) {
      setCustomDocumentText(defaultDocumentContent);
    }
  }, [defaultDocumentContent, isDocumentEdited]);

  // Maintenance Fee Handlers
  const handleAddMaintenanceFee = () => {
    const newRow: MaintenanceFeeRow = {
      id: String(Date.now()),
      category:
        DEFAULT_MAINTENANCE_CATEGORIES[maintenanceFees.length % DEFAULT_MAINTENANCE_CATEGORIES.length] ||
        "General Repairs",
      customerPercentage: 50,
      ownerPercentage: 50,
    };
    setMaintenanceFees((prev) => [...prev, newRow]);
  };

  const handleRemoveMaintenanceFee = (id: string) => {
    setMaintenanceFees((prev) => prev.filter((r) => r.id !== id));
  };

  const handleUpdateCustomerPercent = (id: string, customerPct: number) => {
    const validCustomer = Math.min(100, Math.max(0, customerPct));
    setMaintenanceFees((prev) =>
      prev.map((row) =>
        row.id === id
          ? {
              ...row,
              customerPercentage: validCustomer,
              ownerPercentage: 100 - validCustomer,
            }
          : row,
      ),
    );
  };

  // Step Navigation Validators
  const handleNextToStep2 = () => {
    if (customerMode === "SEARCH" && !selectedUser) {
      showToast.error({
        title: "Customer user required",
        description: "Please select an existing customer user or switch to new customer creation.",
      });
      return;
    }
    if (customerMode === "WALK_IN") {
      if (!walkInData.name.trim()) {
        showToast.error({
          title: "Customer name required",
          description: "Please enter the full name for the new customer.",
        });
        return;
      }
      if (!walkInData.email.trim()) {
        showToast.error({
          title: "Customer email required",
          description: "Please enter an email address for the new customer.",
        });
        return;
      }
    }
    if (!startDate) {
      showToast.error({
        title: "Start date required",
        description: "Please select a start date for the rental contract.",
      });
      return;
    }
    setStep(2);
  };

  const handleNextToStep3 = () => {
    setStep(3);
  };

  const syncInvoiceWithRentState = () => {
    const rentVal =
      typeof agreedRentAmount === "number"
        ? agreedRentAmount
        : Number(agreedRentAmount) || 0;
    const invNumber = invoiceData.document.taxInvoiceNumber;
    const lines: TaxInvoiceLineItem[] = [
      {
        id: "line-rent-1",
        no: 1,
        description: `Agreed rental payment: Unit ${unit?.code || unit?.name || "Room"}`,
        descriptionDetails: `Rental contract #${unit?.code || "48"}, ${billingCycle}`,
        note: `Standard lease period: ${startDate} to ${endDate}`,
        referenceInvoice: invNumber,
        quantity: 1,
        unit: "month",
        unitPrice: rentVal,
        amount: rentVal,
      },
    ];

    const depositVal =
      typeof securityDeposit === "number"
        ? securityDeposit
        : Number(securityDeposit) || 0;

    if (depositVal > 0) {
      lines.push({
        id: "line-security-deposit-2",
        no: 2,
        description: "Refundable Tenancy Security Deposit",
        descriptionDetails: `2 Months Deposit for Unit ${unit?.code || unit?.name || "Room"}`,
        note: "Held in escrow, refundable upon contract end inspection",
        referenceInvoice: invNumber,
        quantity: 1,
        unit: "contract",
        unitPrice: depositVal,
        amount: depositVal,
      });
    }

    const totals = computeTaxInvoiceTotals({
      items: lines,
      discountKind: invoiceData.discountKind,
      discount: invoiceData.discount,
      discountPercentage: invoiceData.discountPercentage,
      vatEnabled: invoiceData.vatEnabled,
      vatPercent: invoiceData.vatPercent,
    });

    setInvoiceData((prev) => ({
      ...prev,
      customer: {
        ...prev.customer,
        name: customerDisplayName,
        phone: customerPhone,
        address: prev.customer.address || "198 Sukhumvit Soi 21, Asoke, Bangkok",
        taxId:
          customerMode === "SEARCH" && selectedUser
            ? `0105567${selectedUser.id.toString().padStart(3, "0")}789`
            : prev.customer.taxId,
      },
      document: {
        ...prev.document,
        dueDate: formatToDmyDate(startDate),
        linkedBookingReference: `RC-${unit?.code || "48"}`,
      },
      items: lines,
      subtotal: totals.subtotal,
      beforeVat: totals.beforeVat,
      vatAmount: totals.vatAmount,
      grandTotal: totals.grandTotal,
    }));
  };

  const handleNextToStep4 = () => {
    syncInvoiceWithRentState();
    setStep(4);
  };

  const handleSaveInvoiceDraft = () => {
    showToast.success({
      title: "Invoice Draft Saved",
      description: `Invoice ${invoiceData.document.taxInvoiceNumber} for ${invoiceData.customer.name} saved as Lily draft.`,
    });
  };

  const handleReviewAndIssueInvoice = () => {
    showToast.success({
      title: "Invoice Issued & Contract Created",
      description: `Invoice ${invoiceData.document.taxInvoiceNumber} for ${invoiceData.customer.name} (THB ${formatNumberThb(invoiceData.grandTotal)}) has been issued successfully.`,
    });
    onSuccess?.();
    onOpenChange(false);
  };

  // Final Form Submission Handler
  const handleFinalSubmit = () => {
    const unitCodeName = unit?.code || unit?.name || "Unit";

    if (activeTab === "RENT_NOW") {
      showToast.success({
        title: "Rental Contract Created",
        description: `Direct rental agreement draft for ${unitCodeName} (${customerDisplayName}) with template answers has been created successfully.`,
      });
    } else {
      showToast.success({
        title: "Holding Deposit Agreement Created",
        description: `Holding deposit agreement draft for ${unitCodeName} (${customerDisplayName}) has been created successfully.`,
      });
    }

    onSuccess?.();
    onOpenChange(false);
  };

  if (!unit) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="max-w-6xl w-[96vw] max-h-[92vh] overflow-hidden flex flex-col p-0 bg-background sm:rounded-2xl border border-border shadow-2xl transition-all duration-300"
        >
        {/* Header */}
        <DialogHeader className="shrink-0 border-b border-border/70 px-6 py-4 bg-muted/20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <DialogTitle className="text-xl font-bold text-foreground">
                {step === 4 ? "New Invoice" : "New rental contract"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {step === 4
                  ? "Thai B2B/B2C template with a live preview. Click areas on the preview to jump to the matching fields. Save anytime as a Lily draft."
                  : "Create a rental service contract in four steps: core terms first, then agreement terms, optional template answers, and invoice generation."}
              </DialogDescription>
            </div>
            <div className="shrink-0 flex items-center gap-2">
              {step === 4 ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 px-3.5 text-xs font-semibold"
                    onClick={handleSaveInvoiceDraft}
                  >
                    Save draft
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 px-4 text-xs font-semibold bg-[#D49A42] hover:bg-[#c48d39] text-white shadow-xs border-0"
                    onClick={handleReviewAndIssueInvoice}
                  >
                    Review & issue
                  </Button>
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-bold text-primary shadow-2xs">
                  <Tag className="size-3" />
                  Unit {unit.code || unit.name}
                </span>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Stepper Navigation Indicator (4 Steps - Clickable) */}
        <div className="shrink-0 border-b border-border bg-card px-6 py-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            {/* Step 1 Indicator */}
            <button
              type="button"
              onClick={() => setStep(1)}
              className={cn(
                "flex flex-1 items-center gap-2.5 text-left rounded-lg p-1.5 -m-1.5 transition-all cursor-pointer hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                step === 1 && "bg-primary/5",
              )}
            >
              <div
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                  step >= 1
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {step > 1 ? <Check className="size-3.5 stroke-[3]" /> : "1"}
              </div>
              <div className="min-w-0">
                <p className={cn("text-xs font-bold leading-tight", step === 1 ? "text-primary" : "text-foreground")}>
                  1. Rent Details
                </p>
                <p className="text-[10px] text-muted-foreground truncate leading-tight">
                  Customer, unit, & dates
                </p>
              </div>
            </button>

            {/* Dashed connector line */}
            <div className="hidden sm:block flex-1 border-t border-dashed border-border mx-1" />

            {/* Step 2 Indicator */}
            <button
              type="button"
              onClick={() => setStep(2)}
              className={cn(
                "flex flex-1 items-center gap-2.5 text-left rounded-lg p-1.5 -m-1.5 transition-all cursor-pointer hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                step === 2 && "bg-primary/5",
              )}
            >
              <div
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                  step >= 2
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {step > 2 ? <Check className="size-3.5 stroke-[3]" /> : "2"}
              </div>
              <div className="min-w-0">
                <p className={cn("text-xs font-bold leading-tight", step === 2 ? "text-primary" : "text-foreground")}>
                  2. Contract Terms & Agreement
                </p>
                <p className="text-[10px] text-muted-foreground truncate leading-tight">
                  Terms or deposit & fees
                </p>
              </div>
            </button>

            {/* Dashed connector line */}
            <div className="hidden sm:block flex-1 border-t border-dashed border-border mx-1" />

            {/* Step 3 Indicator */}
            <button
              type="button"
              onClick={() => setStep(3)}
              className={cn(
                "flex flex-1 items-center gap-2.5 text-left rounded-lg p-1.5 -m-1.5 transition-all cursor-pointer hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                step === 3 && "bg-primary/5",
              )}
            >
              <div
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                  step >= 3
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {step > 3 ? <Check className="size-3.5 stroke-[3]" /> : "3"}
              </div>
              <div className="min-w-0">
                <p className={cn("text-xs font-bold leading-tight", step === 3 ? "text-primary" : "text-foreground")}>
                  3. Additional Template
                </p>
                <p className="text-[10px] text-muted-foreground truncate leading-tight">
                  Template answers & clauses
                </p>
              </div>
            </button>

            {/* Dashed connector line */}
            <div className="hidden sm:block flex-1 border-t border-dashed border-border mx-1" />

            {/* Step 4 Indicator */}
            <button
              type="button"
              onClick={() => setStep(4)}
              className={cn(
                "flex flex-1 items-center gap-2.5 text-left rounded-lg p-1.5 -m-1.5 transition-all cursor-pointer hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:justify-end",
                step === 4 && "bg-primary/5",
              )}
            >
              <div
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                  step === 4
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted text-muted-foreground",
                )}
              >
                4
              </div>
              <div className="min-w-0">
                <p className={cn("text-xs font-bold leading-tight", step === 4 ? "text-primary" : "text-foreground")}>
                  4. Invoice
                </p>
                <p className="text-[10px] text-muted-foreground truncate leading-tight">
                  Preview & issue
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Scrollable Dialog Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-6">
          {/* ========================================================================= */}
          {/* STEP 1: RENT DETAILS */}
          {/* ========================================================================= */}
          {step === 1 && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              {/* 1. Customer User Selection / Creation */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-foreground uppercase tracking-wide">
                  Customer user <span className="text-destructive">*</span>
                </Label>
                <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
                  <CustomerIdentificationSection
                    mode={customerMode}
                    onModeChange={setCustomerMode}
                    selectedUser={selectedUser}
                    onSelectUser={setSelectedUser}
                    walkInData={walkInData}
                    onChangeWalkInData={setWalkInData}
                  />
                </div>
              </div>

              {/* 2. Selected Property Unit (Auto-selected Presentation Card from Photo 5) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-foreground uppercase tracking-wide">
                    Property Unit <span className="text-destructive">*</span>
                  </Label>
                  <span className="text-[11px] text-muted-foreground">Auto-assigned for this rental</span>
                </div>

                <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                  {/* Unit Card Header */}
                  <div className="flex items-center justify-between gap-3 border-b border-border/70 bg-muted/30 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400">
                        <Building2 className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          SELECTED UNIT
                        </p>
                        <p className="truncate text-sm font-bold text-foreground">
                          {unit.code || unit.name}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {unit.status ? unit.status.replace("_", " ") : "Available"}
                    </span>
                  </div>

                  {/* Unit Details Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 px-4 py-3.5 text-xs">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        UNIT NAME
                      </p>
                      <p className="mt-0.5 font-bold text-sm text-foreground truncate">
                        {unit.name || unit.code}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        UNIT CODE
                      </p>
                      <p className="mt-0.5 font-mono font-bold text-sm text-foreground truncate">
                        {unit.code || unit.name}
                      </p>
                    </div>
                    <div className="sm:col-span-1">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        LIST PRICE
                      </p>
                      <p className="mt-0.5 font-bold text-sm text-foreground truncate">
                        {formatCurrencyThb(unit.pricePerMonth ?? 19560)} / month
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        FLOOR
                      </p>
                      <p className="mt-0.5 font-medium text-sm text-foreground truncate">
                        {unitFloorLabel}
                      </p>
                    </div>
                  </div>

                  {/* Unit Footer Link */}
                  <div className="border-t border-border/60 bg-muted/15 px-4 py-2 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:underline cursor-pointer">
                      View unit in property management
                      <ExternalLink className="size-3" />
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Capacity: {unit.capacity ? `${unit.capacity} Persons` : "4 Persons"} · Ocean Tower 1
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Dates & Duration Section */}
              <div className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5 shadow-2xs">
                <div className="flex items-center gap-2 border-b border-border/60 pb-2.5">
                  <Calendar className="size-4 text-primary" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Lease Period & Duration
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                  {/* Start Date */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground">
                      Start date <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-10 text-xs font-medium"
                    />
                  </div>

                  {/* Duration / Contract Term */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground">
                      Duration / Contract term <span className="text-destructive">*</span>
                    </Label>
                    <select
                      value={durationMonths}
                      onChange={(e) => setDurationMonths(Number(e.target.value))}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      {EXTENDED_TERM_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* End Date (Auto-calculated) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold text-foreground">
                        End date <span className="text-destructive">*</span>
                      </Label>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                        Auto-calculated
                      </span>
                    </div>
                    <Input
                      type="date"
                      value={endDate}
                      readOnly
                      title="Calculated from start date and duration"
                      className="h-10 text-xs font-medium bg-muted/40 cursor-default"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-muted-foreground pt-1">
                  💡 The contract end date is computed automatically based on the selected start date and lease duration.
                </p>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 2: CONTRACT TERMS & AGREEMENT (2 TABS: RENT NOW & HOLD DEPOSIT) */}
          {/* ========================================================================= */}
          {step === 2 && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as "RENT_NOW" | "HOLD_DEPOSIT")}
                className="w-full space-y-5"
              >
                {/* 2 Tabs Header Switcher */}
                <TabsList className="grid grid-cols-2 w-full h-11 p-1 bg-muted/60 rounded-xl">
                  <TabsTrigger
                    value="RENT_NOW"
                    className="flex items-center justify-center gap-2 text-xs font-bold py-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-xs"
                  >
                    <FileText className="size-3.5 text-primary" />
                    Rent Now (Direct Contract)
                  </TabsTrigger>
                  <TabsTrigger
                    value="HOLD_DEPOSIT"
                    className="flex items-center justify-center gap-2 text-xs font-bold py-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-xs"
                  >
                    <ShieldCheck className="size-3.5 text-amber-600" />
                    Hold Deposite (Reservation)
                  </TabsTrigger>
                </TabsList>

                {/* ------------------------------------------------------------- */}
                {/* TAB 1: RENT NOW */}
                {/* ------------------------------------------------------------- */}
                <TabsContent value="RENT_NOW" className="space-y-6 mt-0 focus-visible:outline-none">
                  {/* Core Commercial Terms Grid */}
                  <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5 shadow-2xs">
                    <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Contract Terms & Billing
                      </h3>
                      <span className="text-[11px] font-semibold text-primary">
                        {serviceContractTermLabel(contractTermMonths)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Contract Term */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Contract term <span className="text-destructive">*</span>
                        </Label>
                        <select
                          value={contractTermMonths}
                          onChange={(e) => setContractTermMonths(Number(e.target.value))}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          {EXTENDED_TERM_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Cancellation Notice */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Cancellation notice (days) <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          value={cancellationNoticeDays}
                          onChange={(e) => setCancellationNoticeDays(Number(e.target.value) || 0)}
                          className="h-10 text-xs font-medium"
                        />
                      </div>

                      {/* Billing Cycle */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Billing cycle <span className="text-destructive">*</span>
                        </Label>
                        <select
                          value={billingCycle}
                          onChange={(e) => setBillingCycle(e.target.value)}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          {BILLING_CYCLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Payment Due Day */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Payment due day (of month) <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          type="number"
                          min={1}
                          max={31}
                          value={paymentDueDay}
                          onChange={(e) => setPaymentDueDay(Number(e.target.value) || 1)}
                          className="h-10 text-xs font-medium"
                        />
                      </div>

                      {/* Agreed Rent Amount */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Agreed rent amount (THB) <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative">
                          <Input
                            type="number"
                            value={agreedRentAmount}
                            onChange={(e) => setAgreedRentAmount(e.target.value)}
                            className="h-10 text-xs font-medium pr-12"
                          />
                          <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-semibold">
                            THB
                          </span>
                        </div>
                      </div>

                      {/* Security Deposit */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Security deposit (THB)
                        </Label>
                        <div className="relative">
                          <Input
                            type="number"
                            value={securityDeposit}
                            onChange={(e) => setSecurityDeposit(e.target.value)}
                            className="h-10 text-xs font-medium pr-12"
                          />
                          <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-semibold">
                            THB
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Maintenance Request Fees Section (Photo 3) */}
                  <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5 shadow-2xs">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/60 pb-3">
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                          Maintenance request fees
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          For each maintenance category, choose the type and how costs split between customer and owner (must total 100%).
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs font-semibold gap-1.5 shrink-0 self-start sm:self-auto shadow-2xs"
                        onClick={handleAddMaintenanceFee}
                      >
                        <Plus className="size-3.5" />
                        Add fee row
                      </Button>
                    </div>

                    {maintenanceFees.length === 0 ? (
                      /* Empty State */
                      <div className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-8 text-center">
                        <Wrench className="size-8 mx-auto text-muted-foreground/60 mb-2" />
                        <p className="text-sm font-semibold text-foreground">No maintenance fee rows yet</p>
                        <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                          Add a row for each request type you bill on this contract (e.g. plumbing, HVAC).
                        </p>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          className="mt-3.5 h-8 text-xs font-semibold gap-1.5"
                          onClick={handleAddMaintenanceFee}
                        >
                          <Plus className="size-3.5" />
                          Add maintenance fee
                        </Button>
                      </div>
                    ) : (
                      /* Fee Rows List */
                      <div className="space-y-3">
                        {maintenanceFees.map((row, idx) => (
                          <div
                            key={row.id}
                            className="rounded-lg border border-border bg-muted/20 p-3.5 space-y-3"
                          >
                            <div className="flex items-center justify-between border-b border-border/60 pb-2">
                              <span className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                                Fee Row {idx + 1}
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => handleRemoveMaintenanceFee(row.id)}
                              >
                                <Trash2 className="size-3.5 mr-1" />
                                Remove
                              </Button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              {/* Category */}
                              <div>
                                <Label className="text-[11px] font-semibold text-foreground">Category</Label>
                                <select
                                  value={row.category}
                                  onChange={(e) => {
                                    const nextCat = e.target.value;
                                    setMaintenanceFees((prev) =>
                                      prev.map((r) => (r.id === row.id ? { ...r, category: nextCat } : r)),
                                    );
                                  }}
                                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs font-medium"
                                >
                                  {DEFAULT_MAINTENANCE_CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>
                                      {cat}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {/* Customer Share % */}
                              <div>
                                <Label className="text-[11px] font-semibold text-foreground">Customer Share (%)</Label>
                                <Input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={row.customerPercentage}
                                  onChange={(e) => handleUpdateCustomerPercent(row.id, Number(e.target.value))}
                                  className="mt-1 h-9 text-xs font-medium"
                                />
                              </div>

                              {/* Owner Share % (Calculated) */}
                              <div>
                                <Label className="text-[11px] font-semibold text-foreground">Owner Share (%)</Label>
                                <Input
                                  type="number"
                                  readOnly
                                  value={row.ownerPercentage}
                                  className="mt-1 h-9 text-xs font-medium bg-muted/40 cursor-default"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>

                {/* ------------------------------------------------------------- */}
                {/* TAB 2: HOLD DEPOSIT (Photo 4) */}
                {/* ------------------------------------------------------------- */}
                <TabsContent value="HOLD_DEPOSIT" className="space-y-6 mt-0 focus-visible:outline-none">
                  {/* Deposit and hold terms (Photo 4) */}
                  <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5 shadow-2xs">
                    <div className="flex items-center gap-2 border-b border-border/60 pb-2.5">
                      <Landmark className="size-4 text-amber-600" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Deposit and hold terms
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {/* Monthly rent amount */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Monthly rent amount (THB)
                        </Label>
                        <Input
                          type="number"
                          value={holdMonthlyRent}
                          onChange={(e) => setHoldMonthlyRent(e.target.value)}
                          className="h-10 text-xs font-medium"
                        />
                      </div>

                      {/* Calculation basis */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Calculation basis
                        </Label>
                        <select
                          value={holdCalcBasis}
                          onChange={(e) => setHoldCalcBasis(e.target.value as "FIXED" | "PERCENTAGE" | "DAILY_RATE")}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          <option value="FIXED">Fixed amount</option>
                          <option value="PERCENTAGE">Percentage</option>
                          <option value="DAILY_RATE">Daily rate</option>
                        </select>
                      </div>

                      {/* Basis parameter input */}
                      {holdCalcBasis === "FIXED" && (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground">
                            Fixed deposit amount (THB)
                          </Label>
                          <Input
                            type="number"
                            value={holdFixedDeposit}
                            onChange={(e) => setHoldFixedDeposit(e.target.value)}
                            className="h-10 text-xs font-medium"
                          />
                        </div>
                      )}
                      {holdCalcBasis === "PERCENTAGE" && (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground">
                            Deposit percentage (%)
                          </Label>
                          <Input
                            type="number"
                            value={holdPercentageRate}
                            onChange={(e) => setHoldPercentageRate(e.target.value)}
                            className="h-10 text-xs font-medium"
                          />
                        </div>
                      )}
                      {holdCalcBasis === "DAILY_RATE" && (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground">
                            Daily rate days
                          </Label>
                          <Input
                            type="number"
                            value={holdDailyRateDays}
                            onChange={(e) => setHoldDailyRateDays(e.target.value)}
                            className="h-10 text-xs font-medium"
                          />
                        </div>
                      )}

                      {/* Calculated deposit amount */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Calculated deposit amount (THB)
                        </Label>
                        <div className="h-10 rounded-md border border-input bg-muted/40 px-3 py-2.5 text-xs font-bold text-foreground">
                          {formatCurrencyThb(calculatedDepositValue)}
                        </div>
                      </div>

                      {/* Hold start date */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Hold start date
                        </Label>
                        <Input
                          type="date"
                          value={holdStartDate}
                          onChange={(e) => setHoldStartDate(e.target.value)}
                          className="h-10 text-xs font-medium"
                        />
                      </div>

                      {/* Hold end date */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Hold end date
                        </Label>
                        <Input
                          type="date"
                          value={holdEndDate}
                          onChange={(e) => setHoldEndDate(e.target.value)}
                          className="h-10 text-xs font-medium"
                        />
                      </div>

                      {/* Payment method */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Payment method
                        </Label>
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          <option value="BANK_TRANSFER">Bank transfer</option>
                          <option value="CASH">Cash</option>
                          <option value="CREDIT_CARD">Credit card</option>
                          <option value="PROMPTPAY">PromptPay QR</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>

                      {/* Bank Details (when bank transfer selected) */}
                      {paymentMethod === "BANK_TRANSFER" && (
                        <>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-foreground">Bank name</Label>
                            <Input
                              value={bankName}
                              onChange={(e) => setBankName(e.target.value)}
                              className="h-10 text-xs font-medium"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-foreground">Bank account name</Label>
                            <Input
                              value={bankAccountName}
                              onChange={(e) => setBankAccountName(e.target.value)}
                              className="h-10 text-xs font-medium"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-foreground">Bank account no.</Label>
                            <Input
                              value={bankAccountNo}
                              onChange={(e) => setBankAccountNo(e.target.value)}
                              className="h-10 text-xs font-medium font-mono"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-foreground">Transfer date</Label>
                            <Input
                              type="date"
                              value={transferDate}
                              onChange={(e) => setTransferDate(e.target.value)}
                              className="h-10 text-xs font-medium"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-foreground">Transfer reference</Label>
                            <Input
                              value={transferReference}
                              onChange={(e) => setTransferReference(e.target.value)}
                              className="h-10 text-xs font-medium font-mono"
                            />
                          </div>
                        </>
                      )}

                      {/* Upon signing disposition */}
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs font-semibold text-foreground">
                          Upon signing, the holding deposit shall be:
                        </Label>
                        <select
                          value={applyOnSign}
                          onChange={(e) => setApplyOnSign(e.target.value)}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          <option value="FIRST_MONTH_RENT">First month rent</option>
                          <option value="SECURITY_DEPOSIT">Security deposit</option>
                          <option value="FULL_REFUND">Full refund on signing</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>

                      {applyOnSign === "OTHER" && (
                        <div className="space-y-1.5 sm:col-span-3">
                          <Label className="text-xs font-semibold text-foreground">If other, please specify</Label>
                          <Input
                            value={applyOnSignOther}
                            onChange={(e) => setApplyOnSignOther(e.target.value)}
                            placeholder="Please specify terms"
                            className="h-10 text-xs font-medium"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Legal Defaults Grid (Photo 4) */}
                  <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5 shadow-2xs">
                    <div className="flex items-center gap-2 border-b border-border/60 pb-2.5">
                      <Scale className="size-4 text-primary" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Legal defaults
                      </h3>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-muted-foreground">Reminder days</Label>
                        <Input
                          type="number"
                          value={reminderDays}
                          onChange={(e) => setReminderDays(Number(e.target.value) || 0)}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-muted-foreground">Refund business days</Label>
                        <Input
                          type="number"
                          value={refundBusinessDays}
                          onChange={(e) => setRefundBusinessDays(Number(e.target.value) || 0)}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-muted-foreground">Dispute negotiation days</Label>
                        <Input
                          type="number"
                          value={disputeDays}
                          onChange={(e) => setDisputeDays(Number(e.target.value) || 0)}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-muted-foreground">Max extensions</Label>
                        <Input
                          type="number"
                          value={maxExtensions}
                          onChange={(e) => setMaxExtensions(Number(e.target.value) || 0)}
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Contract Terms & Maintenance Fees Under Hold Deposit */}
                  <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5 shadow-2xs">
                    <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                      <div className="flex items-center gap-2">
                        <FileText className="size-4 text-primary" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                          Tenancy Terms & Maintenance Sharing
                        </h3>
                      </div>
                      <span className="text-[11px] font-semibold text-primary">
                        {serviceContractTermLabel(contractTermMonths)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Contract Term */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Contract term <span className="text-destructive">*</span>
                        </Label>
                        <select
                          value={contractTermMonths}
                          onChange={(e) => setContractTermMonths(Number(e.target.value))}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          {EXTENDED_TERM_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Cancellation Notice */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Cancellation notice (days) <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          value={cancellationNoticeDays}
                          onChange={(e) => setCancellationNoticeDays(Number(e.target.value) || 0)}
                          className="h-10 text-xs font-medium"
                        />
                      </div>

                      {/* Billing Cycle */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Billing cycle <span className="text-destructive">*</span>
                        </Label>
                        <select
                          value={billingCycle}
                          onChange={(e) => setBillingCycle(e.target.value)}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          {BILLING_CYCLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Payment Due Day */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Payment due day (of month) <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          type="number"
                          min={1}
                          max={31}
                          value={paymentDueDay}
                          onChange={(e) => setPaymentDueDay(Number(e.target.value) || 1)}
                          className="h-10 text-xs font-medium"
                        />
                      </div>

                      {/* Agreed Rent */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Agreed rent amount (THB) <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative">
                          <Input
                            type="number"
                            value={agreedRentAmount}
                            onChange={(e) => setAgreedRentAmount(e.target.value)}
                            className="h-10 text-xs font-medium pr-12"
                          />
                          <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-semibold">
                            THB
                          </span>
                        </div>
                      </div>

                      {/* Security Deposit */}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground">
                          Security deposit (THB)
                        </Label>
                        <div className="relative">
                          <Input
                            type="number"
                            value={securityDeposit}
                            onChange={(e) => setSecurityDeposit(e.target.value)}
                            className="h-10 text-xs font-medium pr-12"
                          />
                          <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-semibold">
                            THB
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Maintenance request fee sub-section */}
                    <div className="pt-3 border-t border-border/60 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold text-foreground">Maintenance request fees</p>
                          <p className="text-[11px] text-muted-foreground">Category sharing between customer & landlord</p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs font-semibold gap-1"
                          onClick={handleAddMaintenanceFee}
                        >
                          <Plus className="size-3" />
                          Add fee row
                        </Button>
                      </div>

                      {maintenanceFees.length === 0 ? (
                        <p className="text-xs text-muted-foreground italic bg-muted/20 p-3 rounded-lg text-center">
                          No maintenance fee rows added. Defaults to 50/50 shared liability.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {maintenanceFees.map((row, idx) => (
                            <div
                              key={row.id}
                              className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border bg-muted/20 text-xs"
                            >
                              <span className="font-semibold text-foreground">{row.category}</span>
                              <div className="flex items-center gap-3">
                                <span>Cust: <strong>{row.customerPercentage}%</strong></span>
                                <span>Owner: <strong>{row.ownerPercentage}%</strong></span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0 text-destructive"
                                  onClick={() => handleRemoveMaintenanceFee(row.id)}
                                >
                                  <Trash2 className="size-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 3: ADDITIONAL TEMPLATE & FORM ANSWERS */}
          {/* ========================================================================= */}
          {step === 3 && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              {/* 1. Template Card (Photo Card 1) */}
              <div className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-2xs space-y-3.5">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Template</h3>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                    Pick an optional Lily form template; answer fields appear below when the template loads.
                  </p>
                </div>

                <div className="space-y-1.5 max-w-xl">
                  <Label className="text-xs font-semibold text-foreground">
                    Additional form template (optional)
                  </Label>
                  <select
                    value={selectedTemplate}
                    onChange={(e) => {
                      setSelectedTemplate(e.target.value);
                      setIsDocumentEdited(false);
                    }}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {TEMPLATE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 2. Additional Form Card (Photo Card 2) */}
              {selectedTemplate !== "NO_TEMPLATE" ? (
                <div className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-2xs space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Additional form</h3>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                      These answers are saved with your rental contract when you create it. Type @ inside any rich-text field to insert a contract variable.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <FileText className="size-3.5 text-primary" />
                        <span>Contract</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setTempWorkspaceText(customDocumentText);
                          setWorkspaceModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                      >
                        <ExternalLink className="size-3.5" />
                        Edit in workspace
                      </button>
                    </div>

                    <p className="text-[11px] text-muted-foreground">
                      Opens a full-page editor. Click an image to resize (corner handles) or align it; changes save when you click Done.
                    </p>

                    {/* Document Preview (Clicking opens Workspace Editor) */}
                    <div
                      onClick={() => setWorkspaceModalOpen(true)}
                      className="group relative rounded-xl border border-border bg-background p-5 sm:p-6 shadow-2xs transition-all hover:border-amber-500/50 cursor-pointer overflow-hidden min-h-[220px]"
                    >
                      {/* Top Right Quick Edit Tooltip */}
                      <div className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-300 shadow-2xs">
                        <Maximize2 className="size-3" />
                        Click to edit in workspace
                      </div>

                      <RichTextAnswerDisplay content={customDocumentText} mode="rich" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center space-y-2">
                  <FileCode2 className="size-8 mx-auto text-muted-foreground/60" />
                  <p className="text-sm font-semibold text-foreground">No Additional Template Selected</p>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    The rental agreement will be generated with core terms and pricing details without extra dynamic form templates.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 4: TAX INVOICE (MATCHING BILLING & PAYMENT CREATE INVOICE PROCESS)   */}
          {/* ========================================================================= */}
          {step === 4 && (
            <div className="space-y-4 animate-in fade-in-50 duration-200">
              <TaxInvoiceInteractiveEditor
                value={invoiceData}
                onChange={setInvoiceData}
                sourceBadgeLabel={`Rental contract #${unit?.code || "48"} · ${invoiceData.document.taxInvoiceNumber}`}
              />
            </div>
          )}
        </div>

        {/* Dialog Footer */}
        <DialogFooter className="shrink-0 border-t border-border/70 px-6 py-3.5 bg-muted/20 flex flex-wrap items-center justify-between gap-2">
          {step === 1 ? (
            <>
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-4 text-xs font-semibold"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                variant="default"
                size="sm"
                className="h-9 px-5 text-xs font-semibold gap-1.5 shadow-xs"
                onClick={handleNextToStep2}
              >
                Next
                <ArrowRight className="size-3.5" />
              </Button>
            </>
          ) : step === 2 ? (
            <>
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-4 text-xs font-semibold gap-1.5"
                onClick={() => setStep(1)}
              >
                <ArrowLeft className="size-3.5" />
                Back
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 px-3 text-xs font-semibold text-muted-foreground hover:text-foreground"
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  className="h-9 px-5 text-xs font-semibold gap-1.5 shadow-xs"
                  onClick={handleNextToStep3}
                >
                  Next
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </>
          ) : step === 3 ? (
            <>
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-4 text-xs font-semibold gap-1.5"
                onClick={() => setStep(2)}
              >
                <ArrowLeft className="size-3.5" />
                Back
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 px-3 text-xs font-semibold text-muted-foreground hover:text-foreground"
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  className="h-9 px-5 text-xs font-semibold gap-1.5 shadow-xs"
                  onClick={handleNextToStep4}
                >
                  Next
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-4 text-xs font-semibold gap-1.5"
                onClick={() => setStep(3)}
              >
                <ArrowLeft className="size-3.5" />
                Back
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 px-3 text-xs font-semibold text-muted-foreground hover:text-foreground"
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 px-4 text-xs font-semibold"
                  onClick={handleSaveInvoiceDraft}
                >
                  Save draft
                </Button>
                <Button
                  size="sm"
                  className="h-9 px-5 text-xs font-semibold gap-1.5 bg-[#D49A42] hover:bg-[#c48d39] text-white shadow-xs border-0"
                  onClick={handleReviewAndIssueInvoice}
                >
                  <Check className="size-3.5" />
                  Review & issue
                </Button>
              </div>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Full-Page Workspace Popup Editor Sheet (Exact RichTextWorkspaceSheet) */}
    <RichTextWorkspaceSheet
      open={workspaceModalOpen}
      onOpenChange={(open) => {
        setWorkspaceModalOpen(open);
      }}
      title="Draft"
      value={customDocumentText}
      onChange={(html) => {
        setCustomDocumentText(html);
        setIsDocumentEdited(true);
      }}
      placeholder="Write your answer..."
      mentionVariables={mentionVariables}
      pdfPreview={pdfPreviewConfig}
    />
    </>
  );
}
