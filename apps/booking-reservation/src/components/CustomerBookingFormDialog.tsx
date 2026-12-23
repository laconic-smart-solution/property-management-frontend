import { useEffect, useMemo, useRef, useState } from "react";
import { readOrganizationIdFromCookie } from "@repo/auth-shared";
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
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  FileCode2,
  FileText,
  Loader2,
  Maximize2,
  PenLine,
  Printer,
  AlertTriangle,
  RotateCcw,
  SlidersHorizontal,
  Eye,
  EyeOff,
  Mail,
  MessageSquare,
  QrCode,
  Share2,
  Sparkles,
  Tag,
  User,
  Users,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { LilyUserCombobox } from "./LilyUserCombobox";
import {
  renderTaxInvoiceBrandingPreview,
  resolveBrandingSourceToDataUrl,
} from "./LilyAuthenticatedFileImage";
import {
  CustomerIdentificationSection,
  type CustomerIdentificationMode,
  type WalkInCustomerData,
} from "./CustomerIdentificationSection";
import { generateSecurePassword } from "./walk-in-customer.utils";
import {
  PrtyUnitMultiSelect,
  resolveUnitPricePerDay,
  resolveUnitCapacity,
  type SelectedUnitItem,
} from "./PrtyUnitMultiSelect";
import { DayScheduleCard, formatDayHeader, type DayScheduleItem } from "./DayScheduleCard";
import { UnitScheduleList } from "./UnitScheduleList";
import { CustomDatePicker } from "./CustomDatePicker";
import { CustomTimePicker } from "./CustomTimePicker";
import type { LilyUserDto } from "../shared/types/lily-user.types";
import { postLilyUsersPageable } from "../shared/api/lily-users-api";
import { lilyMainClient } from "../shared/api/lily-main-client";
import { extractApiErrorMessage } from "../shared/api/extract-api-error-message";
import {
  extractExistingBookingSlots,
  validateScheduleSlotsAvailability,
  type ExistingBookingSlot,
} from "../lib/booking-availability.utils";
import {
  fetchDayPassPackages,
  DEFAULT_DAY_PASS_PACKAGES,
} from "../shared/api/day-pass-api";
import type { DayPassPackageDto } from "@repo/property-management/src/shared/types/prty-api.types";

export interface InitialUnitInput {
  id?: number | string | null;
  unitId?: number | string | null;
  unitRef?: string | null;
  name?: string | null;
  code?: string | null;
  pricePerHour?: number | null;
  pricePerMinute?: number | null;
  pricePerDay?: number | null;
  pricePerMonth?: number | null;
  pricePerSlot?: number | null;
  bookable?: boolean | null;
  rentable?: boolean | null;
  availableFromTime?: string | null;
  availableToTime?: string | null;
  isDayPass?: boolean | null;
}

export interface CustomerBookingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  initialUnit?: InitialUnitInput | null;
  initialDate?: string | null;
  initialStartTime?: string | null;
  initialEndTime?: string | null;
  initialCustomerUserId?: number | null;
}

export type FrmFormOption = {
  id: number;
  name: string;
  inputs?: Array<{
    id: number;
    fieldName: string;
    label: string;
    inputType: string;
    defaultValue?: string;
    options?: Array<{ id: number; label: string; value: string }>;
  }>;
};

function formatToYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getDatesInRange(startIso: string, endIso: string): string[] {
  if (!startIso) return [];
  if (!endIso || endIso < startIso) return [startIso];
  const [sY, sM, sD] = startIso.split("-").map(Number);
  const [eY, eM, eD] = endIso.split("-").map(Number);
  if (!sY || !sM || !sD || !eY || !eM || !eD) return [startIso];
  const start = new Date(sY, sM - 1, sD, 12, 0, 0);
  const end = new Date(eY, eM - 1, eD, 12, 0, 0);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) {
    return [startIso];
  }
  const dates: string[] = [];
  const cur = new Date(start);
  let guard = 0;
  while (cur <= end && guard < 60) {
    dates.push(formatToYmd(cur));
    cur.setDate(cur.getDate() + 1);
    guard++;
  }
  return dates;
}

function computeSlotDurationHours(startTime?: string | null, endTime?: string | null): number {
  if (!startTime || !endTime) return 8;
  const [sH, sM] = startTime.split(":").map(Number);
  const [eH, eM] = endTime.split(":").map(Number);
  if (sH == null || isNaN(sH) || sM == null || isNaN(sM) || eH == null || isNaN(eH) || eM == null || isNaN(eM)) {
    return 8;
  }
  const diffMinutes = eH * 60 + eM - (sH * 60 + sM);
  if (diffMinutes <= 0) return 1;
  return Math.round((diffMinutes / 60) * 100) / 100;
}

function resolveUnitHourlyRate(unit: SelectedUnitItem | InitialUnitInput | null | undefined): number {
  if (!unit) return 0;
  if (typeof unit.pricePerHour === "number" && unit.pricePerHour > 0) {
    return unit.pricePerHour;
  }
  if (typeof unit.pricePerMinute === "number" && unit.pricePerMinute > 0) {
    return Math.round(unit.pricePerMinute * 60);
  }
  if (typeof unit.pricePerSlot === "number" && unit.pricePerSlot > 0) {
    return unit.pricePerSlot;
  }
  return 0;
}

function computeEntrySlotCost(entry: {
  unit: SelectedUnitItem;
  startTime?: string;
  endTime?: string;
}): number {
  if (entry.unit.isDayPass || entry.unit.code === "23-000") {
    if (
      typeof entry.unit.dayPassPackagePrice === "number" &&
      entry.unit.dayPassPackagePrice > 0
    ) {
      return entry.unit.dayPassPackagePrice;
    }
    return entry.unit.dayPassPackageId === 2 ? 460 : 349;
  }
  const dayPrice = resolveUnitPricePerDay(entry.unit);
  if (dayPrice > 0) {
    return dayPrice;
  }
  const hours = computeSlotDurationHours(entry.startTime, entry.endTime);
  const hourlyRate = resolveUnitHourlyRate(entry.unit);
  return Math.round(hours * hourlyRate);
}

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
    if (isNaN(d.getTime())) return "—";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return "—";
  }
}

function formatLongReadableDate(dateInput: string | Date): string {
  try {
    const d = typeof dateInput === "string" ? new Date(dateInput + (dateInput.length === 10 ? "T00:00:00" : "")) : dateInput;
    if (isNaN(d.getTime())) return String(dateInput);
    return d.toLocaleDateString("en-US", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return String(dateInput);
  }
}

function userDisplayName(u: LilyUserDto | null | undefined): string {
  if (!u) return "Selected Customer";
  const fn = u.firstName?.trim() || "";
  const ln = u.lastName?.trim() || "";
  const full = `${fn} ${ln}`.trim();
  return full || u.username || u.email || `User #${u.id}`;
}

export function CustomerBookingFormDialog({
  open,
  onOpenChange,
  onSuccess,
  initialUnit,
  initialDate,
  initialStartTime,
  initialEndTime,
  initialCustomerUserId,
}: CustomerBookingFormDialogProps) {
  const todayIso = useMemo(() => formatToYmd(new Date()), []);

  // Wizard Step (1: Booking Details & Schedule, 2: Booking Contract & Agreement, 3: Tax Invoice)
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [maxStepReached, setMaxStepReached] = useState<1 | 2 | 3>(1);
  const dialogBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (dialogBodyRef.current) {
      dialogBodyRef.current.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [step]);

  // Follow-up Waiting for Payment Dialog State (Post-Issuance)
  const [paymentPendingOpen, setPaymentPendingOpen] = useState(false);
  const [issuedPaymentInfo, setIssuedPaymentInfo] = useState<{
    invoiceId: number | null;
    invoiceNumber: string;
    bookingId: number | null;
    customerUserId: number | null;
    customerName: string;
    username: string;
    email: string;
    password?: string;
    lineId?: string;
    amount: number;
    dueDate: string;
  } | null>(null);
  const [markingAsPaid, setMarkingAsPaid] = useState(false);
  const [payingWithPayni, setPayingWithPayni] = useState(false);
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [showCustomerQr, setShowCustomerQr] = useState(false);

  // Magic Login Ticket & Notification state
  const [magicTicket, setMagicTicket] = useState<{
    ticket: string;
    magicLoginUrl: string;
    expiresAt: string;
  } | null>(null);
  const [generatingTicket, setGeneratingTicket] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendingLine, setSendingLine] = useState(false);
  const [credentialsSentEmail, setCredentialsSentEmail] = useState(false);
  const [credentialsSentLine, setCredentialsSentLine] = useState(false);
  const [customerAppBaseUrl, setCustomerAppBaseUrl] = useState<string>("https://ai-pms.laconic.co.th");
  const [targetOrgCode, setTargetOrgCode] = useState<string>("zenichub");

  const activeMagicLoginUrl = useMemo(() => {
    let targetUrl = magicTicket?.magicLoginUrl;
    if (!targetUrl) {
      const cleanBase = customerAppBaseUrl.replace(/\/+$/, "");
      targetUrl = `${cleanBase}/login`;
    }

    // Auto-resolve localhost port for local development
    if (typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")) {
      if (targetUrl.includes("ai-pms.laconic.co.th")) {
        targetUrl = targetUrl.replace("https://ai-pms.laconic.co.th", `${window.location.protocol}//${window.location.hostname}:7007`);
      }
    }

    if (magicTicket?.ticket) {
      try {
        const u = new URL(targetUrl);
        if (!u.searchParams.has("ticket")) {
          u.searchParams.set("ticket", magicTicket.ticket);
        }
        if (targetOrgCode && !u.searchParams.has("org")) {
          u.searchParams.set("org", targetOrgCode);
        }
        const targetRoute = issuedPaymentInfo?.invoiceId
          ? `/invoices/${issuedPaymentInfo.invoiceId}`
          : (issuedPaymentInfo?.bookingId ? "/invoices" : "/dashboard");
        if (!u.searchParams.has("returnUrl")) {
          u.searchParams.set("returnUrl", targetRoute);
        }
        if (issuedPaymentInfo?.username && issuedPaymentInfo?.password && !u.searchParams.has("magic")) {
          const payload = btoa(`${issuedPaymentInfo.username}:${issuedPaymentInfo.password}`);
          u.searchParams.set("magic", payload);
        }
        return u.toString();
      } catch {
        // fallback
      }
    }
    return targetUrl;
  }, [customerAppBaseUrl, targetOrgCode, magicTicket, issuedPaymentInfo]);

  // Customer Identification State (Matching Rent Flow)
  const [customerMode, setCustomerMode] = useState<CustomerIdentificationMode>("SEARCH");
  const [selectedUser, setSelectedUser] = useState<LilyUserDto | null>(null);
  const [walkInData, setWalkInData] = useState<WalkInCustomerData>({
    customerType: "INDIVIDUAL",
    name: "",
    email: "",
    username: "",
    password: generateSecurePassword(),
    phone: "",
    lineId: "",
  });

  useEffect(() => {
    if (!open || !initialCustomerUserId) return;
    let active = true;
    void lilyMainClient
      .get<{ data?: LilyUserDto; id?: number }>(`/users/${initialCustomerUserId}`)
      .then((res) => {
        if (!active) return;
        const u = (res.data?.data ?? res.data) as unknown as LilyUserDto;
        if (u && (u.id || (u as unknown as { userId?: number }).userId)) {
          setSelectedUser(u);
          setCustomerMode("SEARCH");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, initialCustomerUserId]);

  // Derived Customer Information
  const customerDisplayName = useMemo(() => {
    if (customerMode === "WALK_IN") {
      return walkInData.name.trim() || "Walk-in Customer";
    }
    return userDisplayName(selectedUser);
  }, [customerMode, walkInData.name, selectedUser]);

  const customerEmail = useMemo(() => {
    if (customerMode === "WALK_IN") {
      return walkInData.email.trim() || "walkin@zenichub.com";
    }
    return selectedUser?.email || "customer@zenichub.com";
  }, [customerMode, walkInData.email, selectedUser]);

  const customerPhone = useMemo(() => {
    if (customerMode === "WALK_IN") {
      return walkInData.phone.trim() || "+66 81 234 5678";
    }
    return "+66 81 234 5678";
  }, [customerMode, walkInData.phone]);

  // Date Range State
  const [startDate, setStartDate] = useState(initialDate?.trim() || todayIso);
  const [endDate, setEndDate] = useState(initialDate?.trim() || todayIso);

  // Shared / Default Times & Units
  const [defaultStartTime, setDefaultStartTime] = useState(initialStartTime?.trim() || "08:00");
  const [defaultEndTime, setDefaultEndTime] = useState(initialEndTime?.trim() || "22:00");
  const [defaultUnits, setDefaultUnits] = useState<SelectedUnitItem[]>([]);
  const [stayUnits, setStayUnits] = useState<SelectedUnitItem[]>([]);
  const [customDailyScheduleOpen, setCustomDailyScheduleOpen] = useState(false);

  // Day Pass Packages State & Handlers
  const [dayPassPackages, setDayPassPackages] = useState<DayPassPackageDto[]>(DEFAULT_DAY_PASS_PACKAGES);
  const [selectedPackageId, setSelectedPackageId] = useState<number>(1);

  // Per-Day Custom Schedule & Multi-Day Bulk Apply State
  const [showBulkTimePanel, setShowBulkTimePanel] = useState(false);
  const [bulkStartTime, setBulkStartTime] = useState(initialStartTime?.trim() || "08:00");
  const [bulkEndTime, setBulkEndTime] = useState(initialEndTime?.trim() || "22:00");
  const [daySchedules, setDaySchedules] = useState<DayScheduleItem[]>([]);

  // Total capacity across stay units
  const stayTotalCapacity = useMemo(() => {
    return stayUnits.reduce((sum, u) => sum + resolveUnitCapacity(u), 0);
  }, [stayUnits]);

  // Check if any selected unit is a Day Pass unit (e.g. code "23-000" or isDayPass flag)
  const dayPassUnit = useMemo(() => {
    return (
      stayUnits.find((u) => u.isDayPass || u.code === "23-000") ||
      defaultUnits.find((u) => u.isDayPass || u.code === "23-000") ||
      daySchedules.flatMap((s) => s.selectedUnits).find((u) => u.isDayPass || u.code === "23-000") ||
      (initialUnit && (initialUnit.isDayPass || initialUnit.code === "23-000") ? initialUnit : null) ||
      null
    );
  }, [stayUnits, defaultUnits, daySchedules, initialUnit]);

  const hasDayPassUnit = Boolean(dayPassUnit);

  useEffect(() => {
    if (!dayPassUnit) return;
    let active = true;
    const unitRef = dayPassUnit.id || dayPassUnit.code;
    void fetchDayPassPackages(unitRef).then((pkgs) => {
      if (!active) return;
      if (pkgs && pkgs.length > 0) {
        setDayPassPackages(pkgs);
        // Ensure selected package exists in list
        if (!pkgs.some((p) => p.id === selectedPackageId)) {
          setSelectedPackageId(pkgs[0]?.id || 1);
        }
      }
    });
    return () => {
      active = false;
    };
  }, [dayPassUnit?.id, dayPassUnit?.code]);

  const handleSelectDayPassPackage = (pkg: DayPassPackageDto) => {
    setSelectedPackageId(pkg.id);
    setDefaultStartTime(pkg.startTime);
    setDefaultEndTime(pkg.endTime);
    setBulkStartTime(pkg.startTime);
    setBulkEndTime(pkg.endTime);

    setStayUnits((prev) =>
      prev.map((u) => {
        if (u.isDayPass || u.code === "23-000") {
          return {
            ...u,
            dayPassPackageId: pkg.id,
            dayPassPackageName: pkg.packageName,
            dayPassPackagePrice: pkg.price,
            startTime: pkg.startTime,
            endTime: pkg.endTime,
          };
        }
        return u;
      })
    );

    setDefaultUnits((prev) =>
      prev.map((u) => {
        if (u.isDayPass || u.code === "23-000") {
          return {
            ...u,
            dayPassPackageId: pkg.id,
            dayPassPackageName: pkg.packageName,
            dayPassPackagePrice: pkg.price,
            startTime: pkg.startTime,
            endTime: pkg.endTime,
          };
        }
        return u;
      })
    );

    setDaySchedules((prev) =>
      prev.map((s) => ({
        ...s,
        startTime: pkg.startTime,
        endTime: pkg.endTime,
        selectedUnits: s.selectedUnits.map((u) => {
          if (u.isDayPass || u.code === "23-000") {
            return {
              ...u,
              dayPassPackageId: pkg.id,
              dayPassPackageName: pkg.packageName,
              dayPassPackagePrice: pkg.price,
              startTime: pkg.startTime,
              endTime: pkg.endTime,
            };
          }
          return u;
        }),
      }))
    );

    showToast.success({
      title: `${pkg.packageName} Selected`,
      description: `Time set to ${pkg.startTime} – ${pkg.endTime} (฿${pkg.price.toLocaleString()})`,
    });
  };

  // Primary Stay Room & Space Handler (Applies to all days in stay)
  const handleStayUnitsChange = (newUnits: SelectedUnitItem[]) => {
    const activePkg =
      dayPassPackages.find((p) => p.id === selectedPackageId) ||
      dayPassPackages[0] ||
      DEFAULT_DAY_PASS_PACKAGES[0];

    const normalized = newUnits.map((u) => {
      const isDayPass = Boolean(u.isDayPass || u.code === "23-000");
      if (isDayPass) {
        return {
          ...u,
          isDayPass: true,
          dayPassPackageId: activePkg?.id,
          dayPassPackageName: activePkg?.packageName,
          dayPassPackagePrice: activePkg?.price,
          startTime: activePkg?.startTime || u.startTime || bulkStartTime || defaultStartTime,
          endTime: activePkg?.endTime || u.endTime || bulkEndTime || defaultEndTime,
        };
      }
      return {
        ...u,
        startTime: u.startTime || bulkStartTime || defaultStartTime,
        endTime: u.endTime || bulkEndTime || defaultEndTime,
      };
    });

    setStayUnits(normalized);
    setDefaultUnits(normalized);

    setDaySchedules((prev) =>
      prev.map((day) => ({
        ...day,
        selectedUnits: normalized.map((u) => ({
          ...u,
          startTime: u.startTime || day.startTime || bulkStartTime || defaultStartTime,
          endTime: u.endTime || day.endTime || bulkEndTime || defaultEndTime,
        })),
      }))
    );
  };

  const handleApplyTimePreset = (start: string, end: string) => {
    setBulkStartTime(start);
    setBulkEndTime(end);
    setDefaultStartTime(start);
    setDefaultEndTime(end);

    setStayUnits((prev) =>
      prev.map((u) => ({
        ...u,
        startTime: start,
        endTime: end,
      }))
    );

    setDaySchedules((prev) =>
      prev.map((day) => ({
        ...day,
        startTime: start,
        endTime: end,
        selectedUnits: day.selectedUnits.map((u) => ({
          ...u,
          startTime: start,
          endTime: end,
        })),
      }))
    );
  };

  const handleReapplyStayUnitsToAll = () => {
    if (stayUnits.length === 0) {
      showToast.info({
        title: "No stay units selected",
        description: "Please choose a room or space in the selector above first.",
      });
      return;
    }
    setDaySchedules((prev) =>
      prev.map((day) => ({
        ...day,
        startTime: bulkStartTime || day.startTime,
        endTime: bulkEndTime || day.endTime,
        selectedUnits: stayUnits.map((u) => ({
          ...u,
          startTime: u.startTime || bulkStartTime || day.startTime,
          endTime: u.endTime || bulkEndTime || day.endTime,
        })),
      }))
    );
    showToast.success({
      title: "Stay Units Re-applied",
      description: `Applied ${stayUnits.map((u) => u.name).join(", ")} across all ${daySchedules.length} days.`,
    });
  };

  // Existing Property Bookings & Slot Availability State
  const [existingSlots, setExistingSlots] = useState<ExistingBookingSlot[]>([]);

  useEffect(() => {
    if (!open) return;
    let active = true;

    void lilyMainClient
      .get<{ data?: unknown[] }>("/property-bookings")
      .then((res) => {
        if (!active) return;
        const raw = res.data?.data || [];
        const extracted = extractExistingBookingSlots(raw);
        setExistingSlots(extracted);
      })
      .catch(() => {
        if (!active) return;
        setExistingSlots([]);
      });

    void lilyMainClient
      .get<{ customerAppUrl?: string }>("/auth/magic-login-config")
      .then((res) => {
        if (!active) return;
        if (res.data?.customerAppUrl) {
          setCustomerAppBaseUrl(res.data.customerAppUrl);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [open]);

  // Dates with active bookings to mark on date pickers
  const bookedDatesList = useMemo(() => {
    return Array.from(new Set(existingSlots.map((s) => s.date).filter(Boolean)));
  }, [existingSlots]);

  // Real-time Schedule Conflict Calculation
  const scheduleConflicts = useMemo(() => {
    return validateScheduleSlotsAvailability(daySchedules, existingSlots);
  }, [daySchedules, existingSlots]);

  // Contract Template State (Step 2)
  const [availableTemplates, setAvailableTemplates] = useState<FrmFormOption[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [customDocumentText, setCustomDocumentText] = useState<string>("");
  const [isDocumentEdited, setIsDocumentEdited] = useState(false);
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [tempWorkspaceText, setTempWorkspaceText] = useState<string>("");
  const [customerAgreedTerms, setCustomerAgreedTerms] = useState(true);

  useEffect(() => {
    let active = true;
    void lilyMainClient
      .post<{ data?: FrmFormOption[] }>("/frm/forms/pageable", {
        pageNumber: 1,
        pageSize: 200,
        sortBy: "name",
        sortOrder: "ASC",
      })
      .then((res) => {
        if (!active) return;
        const list = res.data?.data || [];
        setAvailableTemplates(list);
      })
      .catch(() => {
        if (!active) return;
        setAvailableTemplates([]);
      });
    return () => {
      active = false;
    };
  }, []);

  // Invoice State (Step 3) - Full interactive data structure matching Billing & Payment
  const isInitialDayPass = Boolean(initialUnit?.isDayPass || initialUnit?.code === "23-000");
  const initialBasePrice = isInitialDayPass ? 349 : resolveUnitPricePerDay(initialUnit);
  const initialVatAmount = Math.round(initialBasePrice * 0.07 * 100) / 100;
  const initialGrandTotal = Math.round(initialBasePrice * 1.07 * 100) / 100;

  const [invoiceData, setInvoiceData] = useState<TaxInvoiceFullData>(() => ({
    seller: {
      companyName: "ZenicHub Co., Ltd. (Head Office)",
      taxId: "0105567015789",
      address: "170/72 Ocean Tower 1, 23rd Floor, New Ratchadaphisek Rd., Khlong Toei, Khlong Toei, Bangkok 10110 Thailand",
      phone: "022612430",
      email: "info@zenichub.com",
      signatoryTitle: "",
      signatoryName: "ในนามของบริษัท ซีนิคฮับ จำกัด",
      signatoryNameEn: "In the name of Zenichub Co., Ltd",
    },
    customer: {
      name: "Walk-in Guest",
      taxId: "",
      phone: "+66 81 234 5678",
      address: "198 Sukhumvit Soi 21, Asoke, Bangkok",
    },
    document: {
      documentTitleTh: "ต้นฉบับใบแจ้งหนี้",
      documentTitleEn: "ORIGINAL INVOICE",
      documentDate: formatToDmyDate(new Date()),
      taxInvoiceNumber: `INV-BK-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
      dueDate: formatToDmyDate(new Date()),
      documentLabel: "",
      linkedBookingReference: `BK-${new Date().getFullYear()}`,
    },
    items: [
      {
        id: isInitialDayPass ? "line-daypass-1" : "line-1",
        no: 1,
        description: isInitialDayPass
          ? `Facility Booking: ${initialUnit?.name || initialUnit?.code || "Day Pass"} (${initialUnit?.code || "23-000"})`
          : "Facility Room Booking Reservation",
        descriptionDetails: isInitialDayPass
          ? `Day Pass: Standard Day Pass (09:00 – 18:00) • Date: ${initialDate || todayIso}`
          : "Schedule: 09:00 – 17:00",
        note: isInitialDayPass ? "Day pass package reservation" : "Standard terms and conditions apply",
        referenceInvoice: "",
        quantity: 1,
        unit: "Pack",
        unitPrice: initialBasePrice,
        amount: initialBasePrice,
      },
    ],
    discountKind: "fixed",
    discount: 0,
    discountPercentage: 0,
    vatEnabled: "yes",
    vatPercent: 7,
    subtotal: initialBasePrice,
    beforeVat: initialBasePrice,
    vatAmount: initialVatAmount,
    grandTotal: initialGrandTotal,
    remarks: {
      withholdingTaxNoteTh:
        "หมายเหตุ : บริษัทได้รับการยกเว้นภาษีหัก ณ ที่จ่าย 3% ตามเลขที่บัตรส่งเสริม 68-0755-2-00-5-0",
      withholdingTaxNoteEn:
        "Remark : Please do not withhold Tax 3% - Tax exemption by BOI No. 68-0755-2-00-5-0",
      paymentInstructionTh: "กรุณาโอนเงินเข้าบัญชีในนาม บจก. ซีนิคฮับ",
      bankAccountDetails:
        "บัญชีออมทรัพย์ ธ.กสิกรไทย สาขาถนนรัชดาภิเษก(สุขุมวิท-พระราม4) เลขที่บัญชี 212-8-05026-7",
    },
    signatures: {
      customerDate: "",
      accountantDate: formatToDmyDate(new Date()),
      approvedByDate: formatToDmyDate(new Date()),
    },
    templateRevision: "22-12-17",
  }));

  // Sync initialUnit day pass & fetch organization seller overrides
  useEffect(() => {
    if (!open) return;
    const isDayPass = Boolean(initialUnit?.isDayPass || initialUnit?.code === "23-000");
    if (isDayPass) {
      setInvoiceData((prev) => {
        const pkgPrice = 349;
        const vatAmt = Math.round(pkgPrice * 0.07 * 100) / 100;
        const grandTot = Math.round((pkgPrice + vatAmt) * 100) / 100;
        return {
          ...prev,
          items: [
            {
              id: "line-daypass-1",
              no: 1,
              description: `Facility Booking: ${initialUnit?.name || initialUnit?.code || "Day Pass"} (${initialUnit?.code || "23-000"})`,
              descriptionDetails: `Day Pass: Standard Day Pass (09:00 – 18:00) • Date: ${initialDate || todayIso}`,
              note: "Day pass package reservation",
              referenceInvoice: "",
              quantity: 1,
              unit: "Pack",
              unitPrice: pkgPrice,
              amount: pkgPrice,
            },
          ],
          vatEnabled: "yes",
          vatPercent: 7,
          subtotal: pkgPrice,
          beforeVat: pkgPrice,
          vatAmount: vatAmt,
          grandTotal: grandTot,
        };
      });
    }

    const orgIdRaw = readOrganizationIdFromCookie();
    const orgId = orgIdRaw ? Number(orgIdRaw) : null;
    if (orgId && Number.isFinite(orgId) && orgId > 0) {
      let cancelled = false;
      void lilyMainClient
        .get<{ data?: any }>(`/organizations/${orgId}`)
        .then(async (res) => {
          if (cancelled) return;
          const org = res.data?.data;
          if (!org) return;

          const rawLogo = typeof org.logoUrl === "string" ? org.logoUrl.trim() : "";
          const rawStamp =
            typeof org.stampImageUrl === "string" ? org.stampImageUrl.trim() : "";

          // Prefetch JWT-protected org branding into data URLs so dropzone +
          // live preview can use plain <img> (same as a freshly uploaded file).
          const [logoDataUrl, stampDataUrl] = await Promise.all([
            rawLogo ? resolveBrandingSourceToDataUrl(rawLogo) : Promise.resolve(null),
            rawStamp
              ? resolveBrandingSourceToDataUrl(rawStamp)
              : Promise.resolve(null),
          ]);
          if (cancelled) return;

          setInvoiceData((prev) => ({
            ...prev,
            seller: {
              ...prev.seller,
              companyName: org.name
                ? (/\((?:head office|สำนักงานใหญ่)\)$/i.test(org.name)
                    ? org.name
                    : `${org.name} (Head Office)`)
                : prev.seller.companyName,
              taxId: org.companyTaxId
                ? org.companyTaxId.replace(/\D/g, "")
                : prev.seller.taxId,
              address: org.registeredAddress || prev.seller.address,
              phone: org.contactPhone || prev.seller.phone,
              email: org.contactEmail || prev.seller.email,
              logoUrl: logoDataUrl || rawLogo || prev.seller.logoUrl,
              stampImageUrl: stampDataUrl || rawStamp || prev.seller.stampImageUrl,
            },
          }));
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }
  }, [open, initialUnit, initialDate, todayIso]);
  const [submitting, setSubmitting] = useState(false);
  const [unitRatePerSlot, setUnitRatePerSlot] = useState<number>(0);

  const isMultiDay = useMemo(() => {
    return Boolean(startDate && endDate && startDate !== endDate);
  }, [startDate, endDate]);

  const dateList = useMemo(() => {
    return getDatesInRange(startDate, endDate);
  }, [startDate, endDate]);

  // Synchronize daySchedules whenever dateList changes
  useEffect(() => {
    setDaySchedules((prev) => {
      const prevMap = new Map(prev.map((s) => [s.date, s]));
      const templateUnits = stayUnits.length > 0 ? stayUnits : (prev[0]?.selectedUnits || defaultUnits);
      const templateStart = bulkStartTime || defaultStartTime;
      const templateEnd = bulkEndTime || defaultEndTime;
      return dateList.map((d) => {
        const existing = prevMap.get(d);
        if (existing) {
          if (existing.selectedUnits.length === 0 && templateUnits.length > 0) {
            return {
              ...existing,
              selectedUnits: templateUnits.map((u) => ({ ...u })),
            };
          }
          return existing;
        }
        return {
          date: d,
          startTime: templateStart,
          endTime: templateEnd,
          selectedUnits: templateUnits.map((u) => ({ ...u })),
        };
      });
    });
  }, [dateList.join("|"), stayUnits]);

  // Preselect initial unit and initial dates when dialog opens
  useEffect(() => {
    if (!open) return;
    setStep(1);
    setMaxStepReached(1);
    setShowBulkTimePanel(false);
    setInvoiceData((prev) => ({
      ...prev,
      document: {
        ...prev.document,
        taxInvoiceNumber: `INV-BK-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
      },
    }));
    if (initialStartTime?.trim()) {
      setDefaultStartTime(initialStartTime.trim());
      setBulkStartTime(initialStartTime.trim());
    }
    if (initialEndTime?.trim()) {
      setDefaultEndTime(initialEndTime.trim());
      setBulkEndTime(initialEndTime.trim());
    }
    if (initialUnit) {
      const rawId = initialUnit.id ?? initialUnit.unitId;
      if (rawId != null) {
        const dayPrice = resolveUnitPricePerDay(initialUnit);
        const hourly = resolveUnitHourlyRate(initialUnit);
        const capacity = (initialUnit as { capacity?: number }).capacity ?? 5;
        const isDayPassUnit = Boolean(initialUnit.isDayPass || initialUnit.code === "23-000");
        const defaultPkg = DEFAULT_DAY_PASS_PACKAGES[0];
        const preselected: SelectedUnitItem = {
          id: Number(rawId),
          unitRef: initialUnit.unitRef || String(rawId),
          name: initialUnit.name || `Unit #${rawId}`,
          code: initialUnit.code,
          capacity: capacity,
          pricePerHour: hourly,
          pricePerMinute: initialUnit.pricePerMinute,
          pricePerDay: initialUnit.pricePerDay != null ? initialUnit.pricePerDay : dayPrice,
          startTime: isDayPassUnit
            ? defaultPkg?.startTime || "09:00"
            : initialStartTime?.trim() || defaultStartTime || "08:00",
          endTime: isDayPassUnit
            ? defaultPkg?.endTime || "18:00"
            : initialEndTime?.trim() || defaultEndTime || "22:00",
          isDayPass: isDayPassUnit,
          dayPassPackageId: isDayPassUnit ? defaultPkg?.id : undefined,
          dayPassPackageName: isDayPassUnit ? defaultPkg?.packageName : undefined,
          dayPassPackagePrice: isDayPassUnit ? defaultPkg?.price : undefined,
        };
        setStayUnits([preselected]);
        setDefaultUnits([preselected]);
        if (isDayPassUnit) {
          setDefaultStartTime(defaultPkg?.startTime || "09:00");
          setDefaultEndTime(defaultPkg?.endTime || "18:00");
          setBulkStartTime(defaultPkg?.startTime || "09:00");
          setBulkEndTime(defaultPkg?.endTime || "18:00");
          setSelectedPackageId(defaultPkg?.id || 1);
        }
        setDaySchedules((prev) => {
          if (prev.length === 0) {
            return dateList.map((d) => ({
              date: d,
              startTime: preselected.startTime || "08:00",
              endTime: preselected.endTime || "22:00",
              selectedUnits: [{ ...preselected }],
            }));
          }
          return prev.map((s) => ({
            ...s,
            startTime: isDayPassUnit ? (defaultPkg?.startTime || "09:00") : s.startTime,
            endTime: isDayPassUnit ? (defaultPkg?.endTime || "18:00") : s.endTime,
            selectedUnits: [{ ...preselected }],
          }));
        });
      }
    } else {
      setStayUnits([]);
      setDefaultUnits([]);
    }
    setCustomDailyScheduleOpen(false);
    if (initialDate?.trim()) {
      setStartDate(initialDate.trim());
      setEndDate(initialDate.trim());
      setInvoiceData((prev) => ({
        ...prev,
        document: {
          ...prev.document,
          dueDate: formatToDmyDate(initialDate.trim()),
        },
      }));
    }
  }, [open, initialUnit, initialDate, initialStartTime, initialEndTime]);

  // Handle Multi-Day Bulk Time Range Apply
  const handleApplyBulkTimeToAllDays = () => {
    setDaySchedules((prev) =>
      prev.map((day) => ({
        ...day,
        startTime: bulkStartTime,
        endTime: bulkEndTime,
        selectedUnits: day.selectedUnits.map((u) => ({
          ...u,
          startTime: bulkStartTime,
          endTime: bulkEndTime,
        })),
      }))
    );
    setDefaultStartTime(bulkStartTime);
    setDefaultEndTime(bulkEndTime);
    showToast.info({
      title: "Time Range Applied",
      description: `Applied ${bulkStartTime} – ${bulkEndTime} to all days and units.`,
    });
  };

  // Handle individual day schedule updates
  const handleUpdateDaySchedule = (idx: number, updated: DayScheduleItem) => {
    const activePkg =
      dayPassPackages.find((p) => p.id === selectedPackageId) ||
      dayPassPackages[0] ||
      DEFAULT_DAY_PASS_PACKAGES[0];

    const normalizedUnits = updated.selectedUnits.map((u) => {
      if ((u.isDayPass || u.code === "23-000") && u.dayPassPackagePrice == null) {
        return {
          ...u,
          isDayPass: true,
          dayPassPackageId: activePkg?.id,
          dayPassPackageName: activePkg?.packageName,
          dayPassPackagePrice: activePkg?.price,
          startTime: activePkg?.startTime || u.startTime || "09:00",
          endTime: activePkg?.endTime || u.endTime || "18:00",
        };
      }
      return u;
    });

    setDaySchedules((prev) => {
      const next = [...prev];
      next[idx] = {
        ...updated,
        selectedUnits: normalizedUnits,
      };
      return next;
    });
  };

  const handleCopyDay1ToAll = () => {
    if (daySchedules.length === 0) return;
    const first = daySchedules[0];
    if (!first) return;
    setStayUnits(first.selectedUnits.map((u) => ({ ...u })));
    setDaySchedules((prev) =>
      prev.map((s, idx) =>
        idx === 0
          ? s
          : {
              ...s,
              startTime: first.startTime,
              endTime: first.endTime,
              selectedUnits: first.selectedUnits.map((u) => ({ ...u })),
            }
      )
    );
    showToast.info({
      title: "Schedules Copied",
      description: "Day 1 times and unit selections copied to all dates in range.",
    });
  };

  const handleResetToDefaults = () => {
    setDaySchedules(
      dateList.map((d) => ({
        date: d,
        startTime: defaultStartTime,
        endTime: defaultEndTime,
        selectedUnits: defaultUnits.map((u) => ({ ...u })),
      }))
    );
    showToast.info({
      title: "Reset Schedule",
      description: "All dates restored to default time slot and unit selections.",
    });
  };

  // Compute Active Schedule Entries & Units from daySchedules
  const activeScheduleEntries = useMemo(() => {
    const list: Array<{
      date: string;
      unit: SelectedUnitItem;
      startTime: string;
      endTime: string;
    }> = [];

    for (const ds of daySchedules) {
      for (const u of ds.selectedUnits) {
        list.push({
          date: ds.date,
          unit: u,
          startTime: u.startTime || ds.startTime || defaultStartTime,
          endTime: u.endTime || ds.endTime || defaultEndTime,
        });
      }
    }
    return list;
  }, [daySchedules, defaultStartTime, defaultEndTime]);

  const totalSlotsCount = activeScheduleEntries.length;

  // Invoice Financial Calculations
  const rawSubtotal = useMemo(() => {
    return activeScheduleEntries.reduce((sum, entry) => sum + computeEntrySlotCost(entry), 0);
  }, [activeScheduleEntries]);

  const discountVal = invoiceData.discount;
  const beforeVat = invoiceData.beforeVat;
  const vatAmount = invoiceData.vatAmount;
  const grandTotal = invoiceData.grandTotal;
  const includeVat = invoiceData.vatEnabled === "yes";

  // Active template selected by user
  const activeTemplate = useMemo(
    () => availableTemplates.find((t) => t.id === selectedTemplateId) ?? null,
    [availableTemplates, selectedTemplateId],
  );

  // PDF Preview config for RichTextWorkspaceSheet
  const pdfPreviewConfig = useMemo(
    () => ({
      fetchPreviewPdf: async (draftHtml: string) => {
        const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Booking Contract Draft Preview</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #1c1917; line-height: 1.6; }
    h2 { font-size: 1.25rem; font-weight: bold; margin-top: 1.5rem; margin-bottom: 0.5rem; color: #0c0a09; }
    p { margin-bottom: 0.75rem; font-size: 0.875rem; }
    strong { font-weight: 600; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
    th, td { border: 1px solid #ddd; padding: 8px 10px; }
    th { background-color: #f3f4f6; }
  </style>
</head>
<body>
  ${draftHtml}
</body>
</html>`;
        return new Blob([fullHtml], { type: "text/html" });
      },
    }),
    []
  );

  const resetForm = () => {
    setStep(1);
    setMaxStepReached(1);
    setCustomerMode("SEARCH");
    setSelectedUser(null);
    setWalkInData({
      customerType: "INDIVIDUAL",
      name: "",
      email: "",
      username: "",
      password: generateSecurePassword(),
      phone: "",
    });
    setStartDate(todayIso);
    setEndDate(todayIso);
    setDefaultStartTime("08:00");
    setDefaultEndTime("22:00");
    setDefaultUnits([]);
    setStayUnits([]);
    setCustomDailyScheduleOpen(false);
    setShowBulkTimePanel(false);
    setBulkStartTime("08:00");
    setBulkEndTime("22:00");
    setDaySchedules([]);
    setSelectedTemplateId(null);
    setIsDocumentEdited(false);
    setCustomerAgreedTerms(true);
    setInvoiceData((prev) => ({
      ...prev,
      document: {
        ...prev.document,
        taxInvoiceNumber: `INV-BK-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
      },
    }));
  };

  const validateStep1 = (): boolean => {
    if (customerMode === "SEARCH") {
      showToast.error({
        title: "Customer required",
        description: "Please search and select an existing account or continue as walk-in customer.",
      });
      return false;
    }
    if (customerMode === "EXISTING_SELECTED" && !selectedUser) {
      showToast.error({
        title: "Customer required",
        description: "Please select a registered customer.",
      });
      return false;
    }
    if (customerMode === "WALK_IN") {
      if (!walkInData.name.trim()) {
        showToast.error({
          title: "Customer name required",
          description: "Please provide the customer or company name.",
        });
        return false;
      }
      if (!walkInData.email.trim() || !walkInData.email.includes("@")) {
        showToast.error({
          title: "Valid email required",
          description: "Please enter a valid customer email address.",
        });
        return false;
      }
    }
    if (!startDate || !endDate) {
      showToast.error({
        title: "Date range required",
        description: "Please select valid start and end dates.",
      });
      return false;
    }
    if (activeScheduleEntries.length === 0) {
      showToast.error({
        title: "No units selected",
        description: "Please select at least one unit for the booking schedule.",
      });
      return false;
    }
    if (scheduleConflicts.hasConflict && scheduleConflicts.conflicts.length > 0) {
      const first = scheduleConflicts.conflicts[0];
      showToast.error({
        title: "Schedule conflict detected",
        description: `Unit ${first.unitName} is already booked on ${first.date} (${first.requestedStart}–${first.requestedEnd})${first.conflictingSlot.bookingRef ? ` (${first.conflictingSlot.bookingRef})` : ""}. Please switch room on conflict days or pick another unit.`,
      });
      setCustomDailyScheduleOpen(true);
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    if (!customerAgreedTerms) {
      showToast.error({
        title: "Agreement required",
        description: "Please confirm customer agreement before continuing.",
      });
      return false;
    }
    return true;
  };

  const syncInvoiceWithBookingState = () => {
    const lines: TaxInvoiceLineItem[] =
      activeScheduleEntries.length > 0
        ? activeScheduleEntries.map((entry, idx) => {
            const isDayPass = Boolean(entry.unit.isDayPass || entry.unit.code === "23-000");
            if (isDayPass) {
              const pkgPrice =
                typeof entry.unit.dayPassPackagePrice === "number" && entry.unit.dayPassPackagePrice > 0
                  ? entry.unit.dayPassPackagePrice
                  : entry.unit.dayPassPackageId === 2
                  ? 460
                  : 349;
              const pkgName =
                entry.unit.dayPassPackageName ||
                (pkgPrice === 460 ? "Extended Day Pass (09:00 - 23:00)" : "Standard Day Pass (09:00 - 18:00)");

              return {
                id: `line-${idx + 1}-${entry.date}`,
                no: idx + 1,
                description: `Facility Booking: ${entry.unit.name}${entry.unit.code ? ` (${entry.unit.code})` : ""}`,
                descriptionDetails: `Day Pass: ${pkgName} (${entry.startTime} – ${entry.endTime}) • Date: ${entry.date}`,
                note: "Day pass package reservation",
                referenceInvoice: "",
                quantity: 1,
                unit: "Pack",
                unitPrice: pkgPrice,
                amount: pkgPrice,
              };
            }

            const dayPrice = resolveUnitPricePerDay(entry.unit);
            const hours = computeSlotDurationHours(entry.startTime, entry.endTime);
            const hourlyRate = resolveUnitHourlyRate(entry.unit);
            const useDayRate = dayPrice > 0 || hourlyRate === 0;
            const lineUnitPrice = useDayRate ? dayPrice : hourlyRate;
            const lineQuantity = useDayRate ? 1 : hours;
            const lineUnit = useDayRate ? "day" : "hours";
            const lineAmount = useDayRate ? dayPrice : Math.round(hours * hourlyRate);

            return {
              id: `line-${idx + 1}-${entry.date}`,
              no: idx + 1,
              description: `Facility Booking: ${entry.unit.name}${entry.unit.code ? ` (${entry.unit.code})` : ""}`,
              descriptionDetails: useDayRate
                ? `Schedule: ${entry.date} (${entry.startTime} – ${entry.endTime}) • Price per day: THB ${dayPrice.toLocaleString()}/day`
                : `Schedule: ${entry.date} (${entry.startTime} – ${entry.endTime}) • ${hours} hr(s) @ THB ${hourlyRate.toLocaleString()}/hr`,
              note: "Room booking reservation slot",
              referenceInvoice: "",
              quantity: lineQuantity,
              unit: lineUnit,
              unitPrice: lineUnitPrice,
              amount: lineAmount,
            };
          })
        : [
            {
              id: "line-default-1",
              no: 1,
              description: "Facility Room Booking Reservation",
              descriptionDetails: `Period: ${startDate} to ${endDate}`,
              note: "Standard terms and conditions apply",
              referenceInvoice: "",
              quantity: 1,
              unit: "Pack",
              unitPrice: rawSubtotal || 0,
              amount: rawSubtotal || 0,
            },
          ];

    const totals = computeTaxInvoiceTotals({
      items: lines,
      discountKind: invoiceData.discountKind,
      discount: invoiceData.discount,
      discountPercentage: invoiceData.discountPercentage,
      vatEnabled: "yes",
      vatPercent: 7,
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
        documentTitleTh: "ต้นฉบับใบแจ้งหนี้",
        documentTitleEn: "ORIGINAL INVOICE",
        dueDate: formatToDmyDate(startDate),
        linkedBookingReference: `BK-${startDate.replace(/-/g, "")}`,
      },
      items: lines,
      vatEnabled: "yes",
      vatPercent: 7,
      subtotal: totals.subtotal,
      beforeVat: totals.beforeVat,
      vatAmount: totals.vatAmount,
      grandTotal: totals.grandTotal,
    }));
  };

  const handleNextStep = () => {
    if (step === 1) {
      if (validateStep1()) {
        setStep(2);
        setMaxStepReached((prev) => Math.max(prev, 2) as 1 | 2 | 3);
      }
    } else if (step === 2) {
      if (validateStep2()) {
        syncInvoiceWithBookingState();
        setStep(3);
        setMaxStepReached(3);
      }
    }
  };

  const handleStepClick = (targetStep: 1 | 2 | 3) => {
    if (targetStep === step) return;
    if (targetStep <= maxStepReached) {
      if (targetStep === 3) {
        syncInvoiceWithBookingState();
      }
      setStep(targetStep);
    }
  };

  const handlePrevStep = () => {
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
  };

  const ensureCustomerUserId = async (): Promise<number> => {
    let uid: number | undefined;
    if (selectedUser?.id) {
      uid = Number(selectedUser.id);
    } else {
      const email = walkInData.email.trim();
      const rawName = walkInData.name.trim();
      const nameParts = rawName.split(/\s+/);
      const firstName = nameParts[0] || email.split("@")[0] || "Customer";
      const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : "-";
      const username =
        walkInData.username?.trim() ||
        `${email.split("@")[0] || "cust"}_${Math.floor(100 + Math.random() * 900)}`;

      // 1. Check if user with this email already exists in system
      try {
        const searchRes = await postLilyUsersPageable({
          pageNumber: 1,
          pageSize: 5,
          filter: { email },
        });
        const match = searchRes.items.find(
          (u) => u.email?.toLowerCase() === email.toLowerCase()
        );
        if (match?.id) {
          uid = Number(match.id);
        }
      } catch (err) {
        console.warn("Could not check existing user by email:", err);
      }

      // 2. If not found, provision customer user account
      if (!uid) {
        const userRes = await lilyMainClient.post("/users", {
          email,
          firstName,
          lastName,
          username,
          password: walkInData.password || "TempPass123!",
          roleName: "Customer",
        });
        const resData = userRes.data as { data?: { id?: number }; id?: number };
        const newUserId = resData.data?.id ?? resData.id;
        if (!newUserId) {
          throw new Error("Failed to create customer user account for walk-in.");
        }
        uid = Number(newUserId);
      }
    }

    // Save or update phone & LINE ID to user profile
    if (walkInData.phone?.trim() || walkInData.lineId?.trim()) {
      try {
        const lid = walkInData.lineId?.trim() || "";
        const isLineUserId = lid.startsWith("U") && lid.length === 33;
        await lilyMainClient.put(`/user-profiles/by-user/${uid}`, {
          phoneNumber: walkInData.phone?.trim() || undefined,
          lineId: lid || undefined,
          lineUserId: isLineUserId ? lid : undefined,
        });
      } catch (err) {
        console.warn("Could not save user profile phone/lineId:", err);
      }
    }

    return uid;
  };

  const submitPropertyBooking = async (isDraft: boolean) => {
    try {
      setSubmitting(true);
      const customerUserId = await ensureCustomerUserId();

      const slotsPayload = activeScheduleEntries.map((e, idx) => {
        const start = (e.startTime || defaultStartTime || "08:00").trim();
        const end = (e.endTime || defaultEndTime || "22:00").trim();
        const matchingLine = invoiceData.items[idx];
        const slotPrice = matchingLine?.amount != null ? matchingLine.amount : computeEntrySlotCost(e);

        return {
          unitId: Number(e.unit.id),
          scheduleDate: e.date,
          startTime: start.length === 5 ? `${start}:00` : start,
          endTime: end.length === 5 ? `${end}:00` : end,
          isFullDay: start === "00:00" && end === "23:59",
          priceThb: slotPrice,
        };
      });

      const payload = {
        customerUserId,
        bookingType: "BOOKING_CONTRACT",
        bookingReference: invoiceData.document.taxInvoiceNumber,
        startDate,
        endDate,
        totalDays: activeScheduleEntries.length,
        isDraft,
        totalAmountThb: invoiceData.subtotal != null ? invoiceData.subtotal : rawSubtotal,
        vatAmountThb: invoiceData.vatAmount != null ? invoiceData.vatAmount : vatAmount,
        grandTotalThb: invoiceData.grandTotal != null ? invoiceData.grandTotal : grandTotal,
        invoiceDueDate: startDate || todayIso,
        taxInvoiceNumber: invoiceData.document.taxInvoiceNumber,
        templateKey: selectedTemplateId
          ? availableTemplates.find((t) => t.id === selectedTemplateId)?.name ?? null
          : null,
        additionalFormId: selectedTemplateId ?? null,
        customDocumentHtml: customDocumentText,
        customerSigned: customerAgreedTerms,
        slots: slotsPayload,
      };

      const bookingRes = await lilyMainClient.post<{
        data?: { id?: number; taxInvoiceId?: number; taxInvoiceNumber?: string };
      }>("/property-bookings", payload);

      if (isDraft) {
        showToast.success({
          title: "Booking Draft Saved",
          description: `Draft for ${invoiceData.customer.name} (${invoiceData.document.taxInvoiceNumber}) saved successfully.`,
        });
        resetForm();
        onOpenChange(false);
        onSuccess?.();
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("property-booking-changed"));
        }
      } else {
        const invNumber = invoiceData.document.taxInvoiceNumber;
        const total = invoiceData.grandTotal != null ? invoiceData.grandTotal : grandTotal;
        let createdInvoiceId: number | null = bookingRes.data?.data?.taxInvoiceId ?? null;
        if (!createdInvoiceId) {
          try {
            const invRes = await lilyMainClient.post<{ data?: Array<{ id: number; taxInvoiceNumber: string }> }>(
              "/billing/tax-invoices/pageable",
              {
                filter: { taxInvoiceNumber: invNumber },
                page: 0,
                size: 1,
              }
            );
            createdInvoiceId = invRes.data?.data?.[0]?.id ?? null;
          } catch (e) {
            console.warn("Could not query created invoice ID:", e);
          }
        }

        const createdBookingId: number | null = bookingRes.data?.data?.id ?? null;
        const customerUserIdentifier =
          customerMode === "WALK_IN"
            ? (walkInData.username?.trim() || walkInData.email.trim().split("@")[0] || walkInData.email.trim())
            : (selectedUser?.username || selectedUser?.email || "");
        const customerPassword = customerMode === "WALK_IN" ? walkInData.password : undefined;

        showToast.success({
          title: "Booking Contract & Invoice Issued!",
          description: `Invoice ${invNumber} issued with status ISSUED (unpaid).`,
        });

        const info = {
          invoiceId: createdInvoiceId,
          invoiceNumber: invNumber,
          bookingId: createdBookingId,
          customerUserId,
          customerName: invoiceData.customer.name,
          username: customerUserIdentifier,
          email: customerMode === "WALK_IN" ? walkInData.email.trim() : (selectedUser?.email || ""),
          password: customerPassword,
          lineId: walkInData.lineId?.trim() || "",
          amount: total,
          dueDate: startDate || todayIso,
        };

        setIssuedPaymentInfo(info);
        setPaymentCompleted(false);
        setShowCustomerQr(false);
        setPaymentPendingOpen(true);

        void ensureMagicTicket({
          customerUserId,
          username: customerUserIdentifier,
          password: customerPassword,
          bookingId: createdBookingId,
          invoiceId: createdInvoiceId,
        });
      }
    } catch (err) {
      showToast.error({
        title: isDraft ? "Failed to save draft" : "Booking submission failed",
        description: extractApiErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const ensureMagicTicket = async (info: {
    customerUserId: number;
    username: string;
    password?: string;
    bookingId: number | null;
    invoiceId?: number | null;
  }) => {
    try {
      setGeneratingTicket(true);
      const targetRoute = info.invoiceId
        ? `/invoices/${info.invoiceId}`
        : (info.bookingId ? "/invoices" : "/dashboard");
      const res = await lilyMainClient.post<{
        ticket: string;
        magicLoginUrl: string;
        expiresAt: string;
      }>("/auth/magic-login-ticket", {
        userId: info.customerUserId,
        identifier: info.username,
        password: info.password,
        bookingId: info.bookingId,
        targetRoute,
        organizationCode: targetOrgCode,
        ttlMinutes: 60,
      });
      if (res.data) {
        setMagicTicket(res.data);
        if (res.data.magicLoginUrl) {
          try {
            const u = new URL(res.data.magicLoginUrl);
            setCustomerAppBaseUrl(u.origin);
          } catch {
            // ignore
          }
        }
      }
    } catch (e) {
      console.warn("Could not generate magic login ticket:", e);
    } finally {
      setGeneratingTicket(false);
    }
  };

  const handleMarkAsPaid = async () => {
    if (!issuedPaymentInfo) return;
    setMarkingAsPaid(true);
    try {
      let targetId = issuedPaymentInfo.invoiceId;
      if (!targetId) {
        const invRes = await lilyMainClient.post<{ data?: Array<{ id: number; taxInvoiceNumber: string }> }>(
          "/billing/tax-invoices/pageable",
          {
            filter: { taxInvoiceNumber: issuedPaymentInfo.invoiceNumber },
            page: 0,
            size: 1,
          }
        );
        targetId = invRes.data?.data?.[0]?.id ?? null;
      }

      if (targetId) {
        await lilyMainClient.patch(`/billing/tax-invoices/${targetId}/status`, {
          status: "PAID",
        });
      } else {
        throw new Error("Could not find invoice ID to mark as paid.");
      }

      setPaymentCompleted(true);
      showToast.success({
        title: "Payment Received",
        description: `Invoice ${issuedPaymentInfo.invoiceNumber} has been updated to PAID.`,
      });

      if (!magicTicket && issuedPaymentInfo.customerUserId) {
        void ensureMagicTicket({
          customerUserId: issuedPaymentInfo.customerUserId,
          username: issuedPaymentInfo.username,
          password: issuedPaymentInfo.password,
          bookingId: issuedPaymentInfo.bookingId,
          invoiceId: issuedPaymentInfo.invoiceId,
        });
      }

      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("property-booking-changed"));
        window.dispatchEvent(new CustomEvent("tax-invoice-changed"));
      }
      onSuccess?.();
    } catch (err) {
      showToast.error({
        title: "Failed to mark invoice as paid",
        description: extractApiErrorMessage(err),
      });
    } finally {
      setMarkingAsPaid(false);
    }
  };

  const handlePayWithPayni = async () => {
    if (!issuedPaymentInfo) return;
    setPayingWithPayni(true);
    try {
      let targetId = issuedPaymentInfo.invoiceId;
      if (!targetId) {
        const invRes = await lilyMainClient.post<{ data?: Array<{ id: number; taxInvoiceNumber: string }> }>(
          "/billing/tax-invoices/pageable",
          {
            filter: { taxInvoiceNumber: issuedPaymentInfo.invoiceNumber },
            page: 0,
            size: 1,
          }
        );
        targetId = invRes.data?.data?.[0]?.id ?? null;
      }
      if (!targetId) {
        throw new Error("Could not find invoice ID to start Payni checkout.");
      }

      const checkoutRes = await lilyMainClient.post<{
        data?: { redirectUrl?: string; transactionId?: string };
      }>(`/billing/tax-invoices/${targetId}/payni-checkout`);

      const redirectUrl = checkoutRes.data?.data?.redirectUrl?.trim();
      if (!redirectUrl) {
        throw new Error("Payment redirect URL not ready from Payni.");
      }

      const w = 480;
      const h = 720;
      const left = Math.round(window.screenX + (window.outerWidth - w) / 2);
      const top = Math.round(window.screenY + (window.outerHeight - h) / 2);
      const popup = window.open(
        redirectUrl,
        "payni_checkout",
        `popup=yes,width=${w},height=${h},left=${left},top=${top},scrollbars=yes,resizable=yes`
      );

      showToast.success({
        title: "Payni Checkout Opened",
        description: "Complete payment in the Payni checkout window.",
      });

      let pollTimer: number | null = null;
      let isDone = false;
      let inFlight = false;
      let ticks = 0;
      let closedTicks = 0;

      const finishPaid = () => {
        if (isDone) return;
        isDone = true;
        if (pollTimer != null) {
          window.clearInterval(pollTimer);
          pollTimer = null;
        }
        if (typeof window !== "undefined") {
          window.removeEventListener("focus", triggerCheck);
          document.removeEventListener("visibilitychange", triggerCheck);
        }
        try {
          if (popup && !popup.closed) popup.close();
        } catch {
          /* ignore */
        }

        setPaymentCompleted(true);
        showToast.success({
          title: "Payment Received",
          description: `Invoice ${issuedPaymentInfo.invoiceNumber} has been updated to PAID via Payni.`,
        });

        if (!magicTicket && issuedPaymentInfo.customerUserId) {
          void ensureMagicTicket({
            customerUserId: issuedPaymentInfo.customerUserId,
            username: issuedPaymentInfo.username,
            password: issuedPaymentInfo.password,
            bookingId: issuedPaymentInfo.bookingId,
            invoiceId: issuedPaymentInfo.invoiceId,
          });
        }

        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("property-booking-changed"));
          window.dispatchEvent(new CustomEvent("tax-invoice-changed"));
        }
        onSuccess?.();
      };

      const checkPayment = async () => {
        if (isDone || inFlight) return;
        inFlight = true;
        ticks += 1;
        const isClosed = Boolean(popup?.closed);
        if (isClosed) {
          closedTicks += 1;
        }

        try {
          const confirmRes = await lilyMainClient.post<{ data?: boolean }>(
            `/billing/tax-invoices/${targetId}/payni-confirm`
          );
          if (confirmRes.data?.data === true) {
            finishPaid();
            return;
          }
          const invDetail = await lilyMainClient.get<{ data?: { status?: string } }>(
            `/billing/tax-invoices/${targetId}`
          );
          if (invDetail.data?.data?.status === "PAID") {
            finishPaid();
            return;
          }
        } catch {
          /* keep polling */
        } finally {
          inFlight = false;
        }

        if (isClosed && closedTicks >= 6) {
          if (pollTimer != null) {
            window.clearInterval(pollTimer);
            pollTimer = null;
          }
          if (typeof window !== "undefined") {
            window.removeEventListener("focus", triggerCheck);
            document.removeEventListener("visibilitychange", triggerCheck);
          }
          return;
        }

        if (ticks >= 120) {
          if (pollTimer != null) {
            window.clearInterval(pollTimer);
            pollTimer = null;
          }
          if (typeof window !== "undefined") {
            window.removeEventListener("focus", triggerCheck);
            document.removeEventListener("visibilitychange", triggerCheck);
          }
        }
      };

      const triggerCheck = () => {
        void checkPayment();
      };

      if (typeof window !== "undefined") {
        window.addEventListener("focus", triggerCheck);
        document.addEventListener("visibilitychange", triggerCheck);
      }

      pollTimer = window.setInterval(() => {
        void checkPayment();
      }, 1500);
      void checkPayment();
    } catch (err) {
      showToast.error({
        title: "Could not open Payni checkout",
        description: extractApiErrorMessage(err),
      });
    } finally {
      setPayingWithPayni(false);
    }
  };

  const handleCopyText = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showToast.success({
      title: "Copied to Clipboard",
      description: `${label} copied.`,
    });
  };

  const handleSendCredentialsEmail = async () => {
    if (!issuedPaymentInfo) return;
    setSendingEmail(true);
    try {
      const bId = issuedPaymentInfo.bookingId ?? 0;
      await lilyMainClient.post(`/property-bookings/${bId}/send-credentials`, {
        channel: "EMAIL",
        recipientEmail: issuedPaymentInfo.email,
        password: issuedPaymentInfo.password,
        ticket: magicTicket?.ticket,
        paymentCompleted: paymentCompleted,
        invoiceNumber: issuedPaymentInfo.invoiceNumber,
        amount: issuedPaymentInfo.amount,
        dueDate: issuedPaymentInfo.dueDate,
        magicUrl: activeMagicLoginUrl,
      });
      setCredentialsSentEmail(true);
      showToast.success({
        title: "Email Sent Successfully",
        description: paymentCompleted
          ? `Login credentials & magic pass sent to ${issuedPaymentInfo.email}.`
          : `Reservation details & 1-click payment link sent to ${issuedPaymentInfo.email}.`,
      });
    } catch (err) {
      showToast.error({
        title: "Failed to send email",
        description: extractApiErrorMessage(err),
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleOpenCustomerLineProfile = (rawLineId?: string) => {
    if (!rawLineId) {
      showToast.info({
        title: "No LINE ID",
        description: "Customer does not have a LINE ID recorded.",
      });
      return;
    }
    const cleanId = rawLineId.trim().replace(/^@/, "");
    window.open(`https://line.me/ti/p/~${cleanId}`, "_blank");
  };

  const handleShareLineDirect = async () => {
    if (!issuedPaymentInfo) return;
    setSendingLine(true);
    const magicUrl = activeMagicLoginUrl;
    const amountStr = `THB ${(issuedPaymentInfo.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const orgHeader = "ZENICHUB COWORKING SPACE";

    const msg = paymentCompleted
      ? `🎉 ${orgHeader}\n━━━━━━━━━━━━━━━━━━━━\n✅ Workspace Booking Confirmed & Access Pass\n\n• Invoice: ${issuedPaymentInfo.invoiceNumber}\n• Member: ${issuedPaymentInfo.customerName}\n• Total Paid: ${amountStr}\n\n⚡ 1-Tap Member Portal Link:\n${magicUrl}\n\n(Tap link to view your confirmed workspace booking, Wi-Fi pass & tax invoice)\n\n🔑 Member Portal Credentials:\n• Username: ${issuedPaymentInfo.username}\n• Password: ${issuedPaymentInfo.password || "(Your registered password)"}\n━━━━━━━━━━━━━━━━━━━━\n📍 Ocean Tower 1, 23rd Fl., Asoke, Bangkok\n🌐 zenichub.com • 📞 02 261 2430`
      : `🏢 ${orgHeader}\n━━━━━━━━━━━━━━━━━━━━\n📋 Workspace Booking Reserved — Payment Required\n\n• Invoice: ${issuedPaymentInfo.invoiceNumber}\n• Member: ${issuedPaymentInfo.customerName}\n• Total Due: ${amountStr}\n• Due Date: ${issuedPaymentInfo.dueDate || "Immediate"}\n\n⚡ 1-Tap Online Payment Link:\n${magicUrl}\n\n(Tap link to review invoice and pay directly via PromptPay QR or Card)\n\n🔑 Member Portal Credentials:\n• Username: ${issuedPaymentInfo.username}\n• Password: ${issuedPaymentInfo.password || "(Your registered password)"}\n━━━━━━━━━━━━━━━━━━━━\n📍 Ocean Tower 1, 23rd Fl., Asoke, Bangkok\n🌐 zenichub.com • 📞 02 261 2430`;

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(msg);
      }
    } catch {
      // clipboard fallback
    }

    try {
      const bId = issuedPaymentInfo.bookingId ?? 0;
      const res = await lilyMainClient.post<{ lineSent?: boolean; lineStatusNote?: string }>(
        `/property-bookings/${bId}/send-credentials`,
        {
          channel: "LINE",
          recipientEmail: issuedPaymentInfo.email,
          password: issuedPaymentInfo.password,
          ticket: magicTicket?.ticket,
          paymentCompleted: paymentCompleted,
          invoiceNumber: issuedPaymentInfo.invoiceNumber,
          amount: issuedPaymentInfo.amount,
          dueDate: issuedPaymentInfo.dueDate,
          magicUrl: activeMagicLoginUrl,
        }
      );
      setCredentialsSentLine(true);
      if (res.data?.lineSent) {
        showToast.success({
          title: "LINE Notification Dispatched! 📲",
          description: res.data.lineStatusNote || "Direct notification pushed via LINE.",
        });
      } else {
        showToast.success({
          title: "Message & Magic Link Copied! 📲",
          description: "Details copied to clipboard. You can paste directly to the customer on LINE or chat.",
        });
      }
    } catch {
      setCredentialsSentLine(true);
      showToast.success({
        title: "Message & Magic Link Copied! 📲",
        description: "Credentials message and magic pass copied to clipboard for direct sharing.",
      });
    } finally {
      setSendingLine(false);
    }

    try {
      window.open(`https://line.me/R/msg/text/?${encodeURIComponent(msg)}`, "_blank");
    } catch {}
  };

  const handlePrintCustomerPass = () => {
    if (!issuedPaymentInfo) return;
    const qrSvg = document.getElementById("magic-login-qr-svg")?.outerHTML || "";

    const printFrame = document.createElement("iframe");
    printFrame.style.position = "fixed";
    printFrame.style.right = "0";
    printFrame.style.bottom = "0";
    printFrame.style.width = "0px";
    printFrame.style.height = "0px";
    printFrame.style.border = "0";
    document.body.appendChild(printFrame);

    const frameDoc = printFrame.contentWindow?.document;
    if (!frameDoc) {
      window.print();
      return;
    }

    frameDoc.open();
    frameDoc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8"/>
          <title>Member Access Pass - ${issuedPaymentInfo.customerName}</title>
          <style>
            @page {
              size: portrait;
              margin: 6mm;
            }
            * {
              box-sizing: border-box;
            }
            html, body {
              margin: 0;
              padding: 0;
              background: #fff;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              color: #1e293b;
              display: flex;
              justify-content: center;
              padding: 10px;
            }
            .pass-card {
              width: 100%;
              max-width: 420px;
              margin: 0 auto;
              border: 1.5px dashed #94a3b8;
              border-radius: 12px;
              padding: 16px 18px;
              text-align: center;
              page-break-inside: avoid;
              break-inside: avoid;
            }
            .header {
              border-bottom: 1px solid #e2e8f0;
              padding-bottom: 8px;
              margin-bottom: 10px;
            }
            .title {
              font-size: 17px;
              font-weight: 800;
              color: #0f172a;
              margin: 0 0 2px 0;
              letter-spacing: -0.01em;
            }
            .subtitle {
              font-size: 11px;
              color: #64748b;
              margin: 0;
            }
            .badge-paid {
              display: inline-block;
              background: #ecfdf5;
              color: #059669;
              border: 1px solid #a7f3d0;
              font-size: 11px;
              font-weight: 700;
              padding: 3px 12px;
              border-radius: 9999px;
              margin-top: 6px;
            }
            .badge-unpaid {
              display: inline-block;
              background: #fef3c7;
              color: #b45309;
              border: 1px solid #fcd34d;
              font-size: 11px;
              font-weight: 700;
              padding: 3px 12px;
              border-radius: 9999px;
              margin-top: 6px;
            }
            .instructions {
              font-size: 11px;
              color: #334155;
              font-weight: 600;
              margin: 8px 0;
              line-height: 1.35;
            }
            .qr-container {
              display: flex;
              justify-content: center;
              margin: 8px 0;
            }
            .qr-box {
              padding: 8px;
              background: #f8fafc;
              border-radius: 8px;
              border: 1px solid #e2e8f0;
              display: inline-block;
            }
            .qr-box svg {
              width: 140px !important;
              height: 140px !important;
              max-width: 140px;
              max-height: 140px;
              display: block;
            }
            .credentials-table {
              width: 100%;
              border-collapse: collapse;
              margin: 8px 0;
              text-align: left;
              background: #f8fafc;
              border-radius: 8px;
              overflow: hidden;
              font-size: 11px;
            }
            .credentials-table td {
              padding: 5px 10px;
              border-bottom: 1px solid #f1f5f9;
            }
            .credentials-table td.label {
              color: #64748b;
              font-weight: 500;
              width: 32%;
            }
            .credentials-table td.value {
              font-weight: 600;
              color: #0f172a;
              word-break: break-all;
            }
            .footer-notes {
              font-size: 10px;
              color: #94a3b8;
              margin-top: 8px;
              line-height: 1.35;
            }
          </style>
        </head>
        <body>
          <div class="pass-card">
            <div class="header">
              <h1 class="title">ZENICHUB COWORKING SPACE</h1>
              <p class="subtitle">Workspace Reservation &amp; Member Access Pass</p>
              ${paymentCompleted
                ? `<div class="badge-paid">PAYMENT RECEIVED • THB ${issuedPaymentInfo.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>`
                : `<div class="badge-unpaid">AWAITING PAYMENT • THB ${issuedPaymentInfo.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>`
              }
            </div>

            <div class="instructions">
              ${paymentCompleted
                ? "📷 Scan this QR code with your phone camera to instantly log in to your Member Portal, view your Wi-Fi pass & receipts."
                : "📷 Scan this QR code with your phone camera to open your workspace booking and complete payment online via PromptPay QR / Visa Card."
              }
            </div>

            <div class="qr-container">
              <div class="qr-box">
                ${qrSvg}
              </div>
            </div>

            <table class="credentials-table">
              <tr>
                <td class="label">Invoice No:</td>
                <td class="value">${issuedPaymentInfo.invoiceNumber}</td>
              </tr>
              <tr>
                <td class="label">Member Name:</td>
                <td class="value" style="font-family: inherit;">${issuedPaymentInfo.customerName}</td>
              </tr>
              <tr>
                <td class="label">Username:</td>
                <td class="value">${issuedPaymentInfo.username}</td>
              </tr>
              <tr>
                <td class="label">Email:</td>
                <td class="value">${issuedPaymentInfo.email || "—"}</td>
              </tr>
              ${issuedPaymentInfo.password ? `
              <tr>
                <td class="label">Password:</td>
                <td class="value">${issuedPaymentInfo.password}</td>
              </tr>` : ""}
              <tr>
                <td class="label">Portal URL:</td>
                <td class="value" style="font-size: 10px;">${activeMagicLoginUrl}</td>
              </tr>
            </table>

            <div class="footer-notes">
              This one-time magic QR pass is valid for 60 minutes. You can also sign in manually anytime with your credentials.<br/>
              Ocean Tower 1, 23rd Fl., Asoke, Bangkok • info@zenichub.com
            </div>
          </div>
        </body>
      </html>
    `);
    frameDoc.close();

    setTimeout(() => {
      printFrame.contentWindow?.focus();
      printFrame.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(printFrame);
      }, 1000);
    }, 400);
  };

  const handleClosePaymentPending = () => {
    setPaymentPendingOpen(false);
    setIssuedPaymentInfo(null);
    setPaymentCompleted(false);
    setShowCustomerQr(false);
    setMagicTicket(null);
    setCredentialsSentEmail(false);
    setCredentialsSentLine(false);
    setShowPassword(false);
    resetForm();
    onOpenChange(false);
    onSuccess?.();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("property-booking-changed"));
    }
  };

  // Background polling while Waiting for Payment dialog is open
  useEffect(() => {
    if (!paymentPendingOpen || paymentCompleted || !issuedPaymentInfo) return;

    let active = true;
    let targetId = issuedPaymentInfo.invoiceId;

    const pollPaymentStatus = async () => {
      try {
        if (!targetId) {
          const invRes = await lilyMainClient.post<{ data?: Array<{ id: number; taxInvoiceNumber: string }> }>(
            "/billing/tax-invoices/pageable",
            {
              filter: { taxInvoiceNumber: issuedPaymentInfo.invoiceNumber },
              page: 0,
              size: 1,
            }
          );
          targetId = invRes.data?.data?.[0]?.id ?? null;
        }
        if (!targetId || !active) return;

        const invDetail = await lilyMainClient.get<{ data?: { status?: string } }>(
          `/billing/tax-invoices/${targetId}`
        );
        if (active && invDetail.data?.data?.status === "PAID") {
          setPaymentCompleted(true);
          setShowCustomerQr(false);
          showToast.success({
            title: "Payment Received! 🎉",
            description: `Invoice ${issuedPaymentInfo.invoiceNumber} has been updated to PAID.`,
          });
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("property-booking-changed"));
            window.dispatchEvent(new CustomEvent("tax-invoice-changed"));
          }
          onSuccess?.();
        }
      } catch {
        /* silent polling */
      }
    };

    const timer = window.setInterval(pollPaymentStatus, 4000);
    const handleFocus = () => { void pollPaymentStatus(); };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocus);

    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocus);
    };
  }, [paymentPendingOpen, paymentCompleted, issuedPaymentInfo, onSuccess]);

  const handleSaveDraft = async () => {
    if (!validateStep1()) return;
    await submitPropertyBooking(true);
  };

  const handleFinalSubmit = async () => {
    if (!validateStep1() || !validateStep2()) return;
    await submitPropertyBooking(false);
  };

  const handlePrintInvoice = () => {
    const previewEl = document.getElementById("tax-invoice-paper-preview");
    if (!previewEl) {
      window.print();
      return;
    }

    const printFrame = document.createElement("iframe");
    printFrame.style.position = "fixed";
    printFrame.style.right = "0";
    printFrame.style.bottom = "0";
    printFrame.style.width = "0px";
    printFrame.style.height = "0px";
    printFrame.style.border = "0";
    document.body.appendChild(printFrame);

    const frameDoc = printFrame.contentWindow?.document;
    if (!frameDoc) {
      window.print();
      return;
    }

    frameDoc.open();
    frameDoc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Tax Invoice - ${invoiceData.document.taxInvoiceNumber}</title>
        ${Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
          .map((s) => s.outerHTML)
          .join("\n")}
        <style>
          @page { size: A4 portrait; margin: 6mm 8mm; }
          html, body {
            width: 100% !important;
            height: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #fff !important;
            color: #000 !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          }
          * {
            box-sizing: border-box !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          #tax-invoice-paper-preview, .invoice-paper-sheet {
            width: 100% !important;
            max-width: 100% !important;
            min-height: 255mm !important;
            border: none !important;
            box-shadow: none !important;
            margin: 0 auto !important;
            padding: 0 !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            box-sizing: border-box !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .invoice-seller-header, .invoice-meta-header {
            flex-shrink: 0 !important;
          }
          .invoice-table-section {
            display: flex !important;
            flex-direction: column !important;
            flex: 1 1 auto !important;
            min-height: 0 !important;
          }
          .invoice-items-table {
            flex: 1 1 auto !important;
            height: 100% !important;
            min-height: 0 !important;
            width: 100% !important;
            border-collapse: collapse !important;
          }
          .invoice-items-table thead {
            display: table-header-group !important;
          }
          .invoice-items-table tbody {
            display: table-row-group !important;
            height: 100% !important;
          }
          .invoice-items-table tbody tr {
            height: 100% !important;
          }
          .invoice-items-table tbody td {
            vertical-align: top !important;
          }
          .invoice-items-table tbody td > div {
            min-height: 0 !important;
            height: 100% !important;
          }
          .invoice-totals-table, .invoice-footer-table, .invoice-footer-section {
            flex-shrink: 0 !important;
            width: 100% !important;
          }
          .invoice-signatures-grid-3 {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
          }
          .invoice-signatures-grid-4 {
            display: grid !important;
            grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
          }
        </style>
        </head>
        <body>
          <div style="padding: 10px;">
            ${previewEl.outerHTML}
          </div>
          <script>
            window.onload = function() {
              window.focus();
              window.print();
              setTimeout(function() {
                if (window.frameElement) {
                  window.frameElement.remove();
                }
              }, 1000);
            };
          </script>
        </body>
      </html>
    `);
    frameDoc.close();
  };

  return (
    <>
      <Dialog open={open && !paymentPendingOpen} onOpenChange={onOpenChange}>
        <DialogContent className="w-[min(98vw,1680px)] max-w-[min(98vw,1680px)] h-[90vh] max-h-[92vh] overflow-hidden flex flex-col p-0 bg-background sm:rounded-2xl border border-border shadow-2xl transition-all duration-300">
          {/* Fixed Header */}
          <DialogHeader className="shrink-0 border-b border-border/70 px-6 py-4 bg-muted/20">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <DialogTitle className="text-xl font-bold flex items-center gap-2 text-foreground">
                  <Calendar className="h-5 w-5 text-primary" />
                  {step === 1
                    ? "1. Booking Details & Schedule"
                    : step === 2
                    ? "2. Additional Template & Booking Contract"
                    : "3. Tax Invoice Preview & Issuance"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {step === 1
                    ? "Select customer, dates, and unit time slots."
                    : step === 2
                    ? "Select an official contract template and preview or customize terms."
                    : "Review itemized invoice details and official Tax Invoice paper."}
                </DialogDescription>
              </div>

              <div className="shrink-0 flex items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                  Step {step} of 3
                </span>
              </div>
            </div>
          </DialogHeader>

          {/* Fixed 3-Step Wizard Stepper Navigation Indicator */}
          <div className="shrink-0 border-b border-border bg-card px-6 py-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              {/* Step 1 Button */}
              <button
                type="button"
                onClick={() => handleStepClick(1)}
                className={cn(
                  "flex flex-1 items-center gap-2.5 text-left rounded-lg p-1.5 -m-1.5 transition-all focus-visible:outline-none",
                  step === 1 && "bg-primary/5",
                  maxStepReached >= 1 ? "cursor-pointer hover:bg-muted/60" : "cursor-not-allowed opacity-50"
                )}
              >
                <div
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                    step >= 1 ? "bg-primary text-primary-foreground shadow-xs" : "bg-muted text-muted-foreground"
                  )}
                >
                  {step > 1 ? <Check className="size-3.5 stroke-[3]" /> : "1"}
                </div>
                <div className="min-w-0">
                  <p className={cn("text-xs font-bold leading-tight", step === 1 ? "text-primary" : "text-foreground")}>
                    1. Schedule &amp; Units
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate leading-tight">Customer, dates &amp; slots</p>
                </div>
              </button>

              <div className="hidden sm:block flex-1 border-t border-dashed border-border mx-1" />

              {/* Step 2 Button */}
              <button
                type="button"
                disabled={maxStepReached < 2}
                onClick={() => handleStepClick(2)}
                className={cn(
                  "flex flex-1 items-center gap-2.5 text-left rounded-lg p-1.5 -m-1.5 transition-all focus-visible:outline-none",
                  step === 2 && "bg-primary/5",
                  maxStepReached >= 2 ? "cursor-pointer hover:bg-muted/60" : "cursor-not-allowed opacity-50"
                )}
              >
                <div
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                    step >= 2 ? "bg-primary text-primary-foreground shadow-xs" : "bg-muted text-muted-foreground"
                  )}
                >
                  {step > 2 ? <Check className="size-3.5 stroke-[3]" /> : "2"}
                </div>
                <div className="min-w-0">
                  <p className={cn("text-xs font-bold leading-tight", step === 2 ? "text-primary" : "text-foreground")}>
                    2. Booking Contract
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate leading-tight">Template &amp; Agreement</p>
                </div>
              </button>

              <div className="hidden sm:block flex-1 border-t border-dashed border-border mx-1" />

              {/* Step 3 Button */}
              <button
                type="button"
                disabled={maxStepReached < 3}
                onClick={() => handleStepClick(3)}
                className={cn(
                  "flex flex-1 items-center gap-2.5 text-left rounded-lg p-1.5 -m-1.5 transition-all focus-visible:outline-none sm:justify-end",
                  step === 3 && "bg-primary/5",
                  maxStepReached >= 3 ? "cursor-pointer hover:bg-muted/60" : "cursor-not-allowed opacity-50"
                )}
              >
                <div
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                    step === 3 ? "bg-primary text-primary-foreground shadow-xs" : "bg-muted text-muted-foreground"
                  )}
                >
                  3
                </div>
                <div className="min-w-0">
                  <p className={cn("text-xs font-bold leading-tight", step === 3 ? "text-primary" : "text-foreground")}>
                    3. Tax Invoice
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate leading-tight">Live Paper &amp; Issue</p>
                </div>
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* Scrollable Dialog Body */}
            <div ref={dialogBodyRef} className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-6">
            {/* ========================================================================= */}
            {/* STEP 1: BOOKING DETAILS & SCHEDULE                                       */}
            {/* ========================================================================= */}
            {step === 1 && (
              <div className="space-y-5 animate-in fade-in-50 duration-200">
                {/* Customer Identification (Search or Walk-in) */}
                <CustomerIdentificationSection
                  mode={customerMode}
                  onModeChange={setCustomerMode}
                  selectedUser={selectedUser}
                  onSelectUser={setSelectedUser}
                  walkInData={walkInData}
                  onChangeWalkInData={setWalkInData}
                />

                {/* Date Range Box */}
                <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
                  <Label className="font-medium text-foreground flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    Booking Date Range
                  </Label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="book-start-date" className="text-xs text-muted-foreground">
                        Start Date
                      </Label>
                      <CustomDatePicker
                        id="book-start-date"
                        minDate={todayIso}
                        value={startDate}
                        bookedDates={bookedDatesList}
                        onChange={(newStart) => {
                          setStartDate(newStart);
                          if (endDate < newStart) setEndDate(newStart);
                          setInvoiceData((prev) => ({
                            ...prev,
                            document: {
                              ...prev.document,
                              dueDate: formatToDmyDate(newStart),
                            },
                          }));
                        }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="book-end-date" className="text-xs text-muted-foreground">
                        End Date
                      </Label>
                      <CustomDatePicker
                        id="book-end-date"
                        minDate={startDate || todayIso}
                        value={endDate}
                        bookedDates={bookedDatesList}
                        onChange={(newEnd) => setEndDate(newEnd)}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full font-medium bg-primary/10 text-primary">
                      {dateList.length === 1 ? "Single Day Booking" : `${dateList.length} Days Range`}
                    </span>
                    <span>•</span>
                    <span>{startDate === endDate ? `Active on ${startDate}` : `${startDate} to ${endDate}`}</span>
                  </div>
                </div>

                {/* Primary Stay Room & Unit Selection (PMS / Agoda Style) */}
                <div className="rounded-xl border border-primary/25 bg-card p-4 space-y-4 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                    <div>
                      <h4 className="font-semibold text-sm text-foreground flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-primary" />
                        <span>Room &amp; Space Selection</span>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                          {isMultiDay ? `Applies to all ${dateList.length} days` : "Single Day"}
                        </span>
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {isMultiDay
                          ? `Select unit(s) once for the entire stay (${startDate} to ${endDate}). All ${dateList.length} days will be automatically assigned.`
                          : "Select the facility unit or room for this reservation."}
                      </p>
                    </div>

                    {stayUnits.length > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                          <Check className="h-3 w-3" />
                          <span>{stayUnits.length} unit(s) selected</span>
                        </span>
                        <span className="text-xs font-semibold bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          <span>Capacity: {stayTotalCapacity} pax</span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Stay Units Combobox */}
                  <div className="space-y-2">
                    <PrtyUnitMultiSelect
                      selectedUnits={stayUnits}
                      scheduleDate={startDate}
                      existingSlots={existingSlots}
                      onChange={handleStayUnitsChange}
                      defaultStartTime={bulkStartTime}
                      defaultEndTime={bulkEndTime}
                      showChips={true}
                      placeholder={isMultiDay ? "Choose room or space for all days in this stay..." : "Choose room or space..."}
                    />
                  </div>

                  {/* Unified Time Range & Operating Hours */}
                  <div className="rounded-lg border border-border/70 bg-muted/30 p-3.5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        <span>Operating Hours &amp; Schedule {isMultiDay ? `(All ${dateList.length} Days)` : ""}</span>
                      </Label>

                      {/* Quick preset buttons */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleApplyTimePreset("08:00", "22:00")}
                          className={cn(
                            "px-2.5 py-0.5 text-[11px] font-medium rounded-full border transition-all cursor-pointer",
                            bulkStartTime === "08:00" && bulkEndTime === "22:00"
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background text-muted-foreground border-border hover:border-primary/50"
                          )}
                        >
                          Full Day (08:00–22:00)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyTimePreset("09:00", "18:00")}
                          className={cn(
                            "px-2.5 py-0.5 text-[11px] font-medium rounded-full border transition-all cursor-pointer",
                            bulkStartTime === "09:00" && bulkEndTime === "18:00"
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background text-muted-foreground border-border hover:border-primary/50"
                          )}
                        >
                          Business (09:00–18:00)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyTimePreset("09:00", "13:00")}
                          className={cn(
                            "px-2.5 py-0.5 text-[11px] font-medium rounded-full border transition-all cursor-pointer",
                            bulkStartTime === "09:00" && bulkEndTime === "13:00"
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background text-muted-foreground border-border hover:border-primary/50"
                          )}
                        >
                          Morning (09:00–13:00)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyTimePreset("13:00", "18:00")}
                          className={cn(
                            "px-2.5 py-0.5 text-[11px] font-medium rounded-full border transition-all cursor-pointer",
                            bulkStartTime === "13:00" && bulkEndTime === "18:00"
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background text-muted-foreground border-border hover:border-primary/50"
                          )}
                        >
                          Afternoon (13:00–18:00)
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 pt-1">
                      <div className="space-y-1">
                        <Label htmlFor="bulk-start-time" className="text-[11px] text-muted-foreground">
                          Start Time
                        </Label>
                        <CustomTimePicker
                          id="bulk-start-time"
                          value={bulkStartTime}
                          onChange={(val) => handleApplyTimePreset(val, bulkEndTime)}
                          isEndTime={false}
                          maxTime={bulkEndTime}
                          className="h-8.5 text-xs bg-background w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="bulk-end-time" className="text-[11px] text-muted-foreground">
                          End Time
                        </Label>
                        <CustomTimePicker
                          id="bulk-end-time"
                          value={bulkEndTime}
                          onChange={(val) => handleApplyTimePreset(bulkStartTime, val)}
                          isEndTime={true}
                          minTime={bulkStartTime}
                          className="h-8.5 text-xs bg-background w-full"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Day Pass Package Selection (when a Day Pass unit like 23-000 is included) */}
                {hasDayPassUnit && (
                  <div className="rounded-xl border-2 border-primary/25 bg-primary/5 p-4 space-y-3.5 shadow-2xs animate-in fade-in-50 duration-200">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-primary/15 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Sparkles className="size-4 text-primary" />
                        <h4 className="font-semibold text-sm text-foreground">
                          Day Pass Package Options
                        </h4>
                        <span className="text-xs bg-primary/10 text-primary font-mono font-semibold px-2 py-0.5 rounded-full border border-primary/20">
                          {dayPassUnit?.code || "Day Pass"}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-primary/90 bg-white/80 dark:bg-card/80 px-2.5 py-0.5 rounded-full border border-primary/20">
                        Fixed Package Pricing
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      This unit is configured as a Day Pass. Choose a package option below to automatically apply the time window and calculate the booking amount:
                    </p>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {dayPassPackages.map((pkg) => {
                        const isSelected = selectedPackageId === pkg.id;
                        return (
                          <div
                            key={pkg.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => handleSelectDayPassPackage(pkg)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                handleSelectDayPassPackage(pkg);
                              }
                            }}
                            className={cn(
                              "relative flex flex-col justify-between p-3.5 rounded-xl border-2 cursor-pointer transition-all",
                              isSelected
                                ? "border-primary bg-background shadow-xs ring-2 ring-primary/20"
                                : "border-border/70 bg-background/80 hover:border-primary/40 hover:bg-background"
                            )}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                                  <span
                                    className={cn(
                                      "size-4 rounded-full border-2 flex items-center justify-center shrink-0",
                                      isSelected ? "border-primary" : "border-muted-foreground"
                                    )}
                                  >
                                    {isSelected && <span className="size-2 rounded-full bg-primary" />}
                                  </span>
                                  <span>{pkg.packageName}</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground ml-6 font-medium">
                                  <Clock className="size-3.5 text-primary" />
                                  <span>{pkg.startTime} – {pkg.endTime}</span>
                                </div>
                              </div>
                              <div className="text-right">
                                <span className="text-base font-extrabold text-primary font-mono">
                                  ฿{pkg.price.toLocaleString()}
                                </span>
                                <span className="block text-[10px] text-muted-foreground">/ person</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Schedule Conflicts Banner */}
                {scheduleConflicts.hasConflict && (
                  <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 flex items-start gap-3 shadow-2xs animate-in fade-in duration-200">
                    <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs">
                      <div className="font-bold text-destructive">
                        Schedule Conflict Detected ({scheduleConflicts.conflicts.length})
                      </div>
                      <p className="text-muted-foreground">
                        The requested time slot for {scheduleConflicts.conflicts.map((c) => `${c.unitName} (${c.date} ${c.requestedStart}–${c.requestedEnd})`).join(", ")} overlaps with an existing reservation. Please modify the unit schedule or pick another time slot.
                      </p>
                    </div>
                  </div>
                )}

                {/* Multi-Day Schedule Breakdown (Agoda / PMS Collapsible Style) */}
                {isMultiDay && (
                  <div className="rounded-xl border border-border bg-card p-4 space-y-4 shadow-2xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
                      <div>
                        <h4 className="font-semibold text-sm text-foreground flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-primary" />
                          <span>Daily Schedule Breakdown ({daySchedules.length} Days)</span>
                        </h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {stayUnits.length > 0
                            ? `All ${daySchedules.length} days are automatically booked with ${stayUnits.map((u) => u.name).join(", ")}.`
                            : "Select rooms above to automatically assign to all days."}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          type="button"
                          variant={customDailyScheduleOpen ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCustomDailyScheduleOpen((prev) => !prev)}
                          className="h-8 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                          <span>{customDailyScheduleOpen ? "Hide Day Breakdown" : "Customize Individual Days"}</span>
                          {customDailyScheduleOpen ? (
                            <ChevronUp className="h-3.5 w-3.5 ml-0.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5 ml-0.5" />
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* Partial Conflict Quick Alert Banner */}
                    {scheduleConflicts.hasConflict && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
                          <div>
                            <span className="font-bold">Partial Availability Detected (Split Stay Needed):</span>
                            <span className="ml-1 text-muted-foreground">
                              This room is only available on {daySchedules.length - scheduleConflicts.conflicts.length} of {daySchedules.length} days. {scheduleConflicts.conflicts.length} day(s) have existing reservations.
                            </span>
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setCustomDailyScheduleOpen(true)}
                          className="h-7 text-xs font-semibold shrink-0 border-amber-500/40 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                        >
                          Switch Room on Conflict Days
                        </Button>
                      </div>
                    )}

                    {/* Collapsed Stay Summary Table (PMS / Agoda Style) */}
                    {!customDailyScheduleOpen ? (
                      <div className="rounded-lg border border-border/70 overflow-hidden bg-muted/20">
                        <table className="w-full text-xs">
                          <thead className="bg-muted/60 text-muted-foreground font-semibold border-b border-border/60">
                            <tr>
                              <th className="py-2.5 px-3 text-left">Day &amp; Date</th>
                              <th className="py-2.5 px-3 text-left">Assigned Room / Unit</th>
                              <th className="py-2.5 px-3 text-left">Schedule Hours</th>
                              <th className="py-2.5 px-3 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/40">
                            {daySchedules.map((day, idx) => {
                              const hasUnits = day.selectedUnits.length > 0;
                              const dayConflicts = scheduleConflicts.conflicts.filter((c) => c.date === day.date);
                              const isDayConflicted = dayConflicts.length > 0;

                              return (
                                <tr
                                  key={day.date}
                                  className={cn(
                                    "transition-colors",
                                    isDayConflicted
                                      ? "bg-destructive/10 hover:bg-destructive/15"
                                      : "hover:bg-muted/30"
                                  )}
                                >
                                  <td className="py-2.5 px-3 font-medium text-foreground whitespace-nowrap">
                                    {formatDayHeader(day.date, idx)}
                                  </td>
                                  <td className="py-2.5 px-3 text-muted-foreground">
                                    {hasUnits ? (
                                      <div className="space-y-1">
                                        <div className="flex flex-wrap gap-1">
                                          {day.selectedUnits.map((u) => (
                                            <span
                                              key={u.id}
                                              className={cn(
                                                "inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium text-[11px]",
                                                isDayConflicted
                                                  ? "bg-destructive/15 text-destructive border border-destructive/25"
                                                  : "bg-primary/10 text-primary"
                                              )}
                                            >
                                              <Building2 className="h-3 w-3" />
                                              {u.name} {u.code ? `(${u.code})` : ""}
                                            </span>
                                          ))}
                                        </div>
                                        {isDayConflicted && (
                                          <p className="text-[10px] text-destructive font-semibold">
                                            Occupied: {dayConflicts.map((c) => c.conflictingSlot.bookingRef || "Existing booking").join(", ")}
                                          </p>
                                        )}
                                      </div>
                                    ) : (
                                      <span className="text-amber-500 font-medium italic">
                                        No unit selected (choose above)
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-muted-foreground font-mono whitespace-nowrap">
                                    {day.startTime} – {day.endTime}
                                  </td>
                                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                    {isDayConflicted ? (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-destructive bg-destructive/15 border border-destructive/25 px-2 py-0.5 rounded-full">
                                        <AlertTriangle className="h-3 w-3" />
                                        Conflict / Booked
                                      </span>
                                    ) : hasUnits ? (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                                        <Check className="h-3 w-3" />
                                        Available
                                      </span>
                                    ) : (
                                      <span className="text-[11px] text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">
                                        Pending
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      /* Expanded Full Day Cards for granular overrides */
                      <div className="space-y-4 pt-1">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                          <span className="text-xs text-muted-foreground font-medium">
                            Customize individual days (e.g. room switches mid-stay or varying hours):
                          </span>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={handleReapplyStayUnitsToAll}
                              className="h-7 text-xs flex items-center gap-1"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Re-apply Stay Units
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={handleCopyDay1ToAll}
                              className="h-7 text-xs flex items-center gap-1"
                            >
                              <Copy className="h-3 w-3" />
                              Copy Day 1 to All
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-3.5">
                          {daySchedules.map((schedule, idx) => (
                            <DayScheduleCard
                              key={schedule.date}
                              dayIndex={idx}
                              schedule={schedule}
                              existingSlots={existingSlots}
                              dayPassPackages={dayPassPackages}
                              onChange={(updated) => handleUpdateDaySchedule(idx, updated)}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* For Single-Day booking: show UnitScheduleList if unit selected */}
                {!isMultiDay && stayUnits.length > 0 && (
                  <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-2xs">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Unit Schedule Slots &amp; Pricing
                    </h4>
                    <UnitScheduleList
                      units={stayUnits}
                      scheduleDate={startDate}
                      existingSlots={existingSlots}
                      defaultStartTime={bulkStartTime}
                      defaultEndTime={bulkEndTime}
                      dayPassPackages={dayPassPackages}
                      onChange={handleStayUnitsChange}
                      title="Scheduled Units"
                    />
                  </div>
                )}
              </div>
            )}

            {/* ========================================================================= */}
            {/* STEP 2: ADDITIONAL TEMPLATE & CONTRACT PREVIEW (MATCHING RENT STEP 3)    */}
            {/* ========================================================================= */}
            {step === 2 && (
              <div className="space-y-6 animate-in fade-in-50 duration-200">
                {/* 1. Template Card (Photo Card 1) */}
                <div className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-2xs space-y-3.5">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Template</h3>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                      Pick an optional Lily contract template; answers and preview appear below when the template loads.
                    </p>
                  </div>

                  <div className="space-y-1.5 max-w-xl">
                    <Label className="text-xs font-semibold text-foreground">
                      Additional form template (optional)
                    </Label>
                    <select
                      value={selectedTemplateId ?? ""}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : null;
                        setSelectedTemplateId(val);
                        setIsDocumentEdited(false);
                      }}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="">No additional form template (Skip)</option>
                      {availableTemplates.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 2. Additional Form / Live Preview Card (Photo Card 2) */}
                {selectedTemplateId != null ? (
                  <div className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-2xs space-y-4">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        {availableTemplates.find((t) => t.id === selectedTemplateId)?.name || "Additional form"}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                        These terms and details are saved with your booking contract when created. Click the document preview below or &ldquo;Edit in workspace&rdquo; to customize.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                          <FileText className="size-3.5 text-primary" />
                          <span>Booking Contract Document</span>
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
                        Opens a full-page editor. Click any text to customize legal terms; changes save when you click Done.
                      </p>

                      {/* Document Preview (Clicking opens Workspace Editor) */}
                      <div
                        onClick={() => {
                          setTempWorkspaceText(customDocumentText);
                          setWorkspaceModalOpen(true);
                        }}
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

                    {/* Agreement Checkbox */}
                    <div className="rounded-lg border border-primary/20 bg-primary/5 p-3.5 space-y-2">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={customerAgreedTerms}
                          onChange={(e) => setCustomerAgreedTerms(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-primary text-primary focus:ring-primary"
                        />
                        <div className="text-xs">
                          <span className="font-semibold text-foreground block">
                            Customer Agreement &amp; Sign-off Confirmed
                          </span>
                          <span className="text-muted-foreground">
                            Customer acknowledges room usage conditions, scheduled time slots, and property rules.
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center space-y-2">
                    <FileCode2 className="size-8 mx-auto text-muted-foreground/60" />
                    <p className="text-sm font-semibold text-foreground">No Additional Template Selected</p>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto">
                      The booking contract will be created with default system schedules and pricing details without an attached rich document.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ========================================================================= */}
            {/* STEP 3: TAX INVOICE (MATCHING BILLING & PAYMENT CREATE INVOICE PROCESS)   */}
            {/* ========================================================================= */}
            {step === 3 && (
              <div className="space-y-4 animate-in fade-in-50 duration-200">
                <TaxInvoiceInteractiveEditor
                  value={invoiceData}
                  onChange={setInvoiceData}
                  sourceBadgeLabel={`Booking contract · ${invoiceData.document.taxInvoiceNumber}`}
                  renderBrandingPreview={renderTaxInvoiceBrandingPreview}
                />
              </div>
            )}

            </div>

            {/* Fixed Dialog Footer & Wizard Navigation */}
            <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4 flex flex-row items-center justify-between gap-2">
              {step < 3 ? (
                <>
                  <div>
                    {step > 1 ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handlePrevStep}
                        className="flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Previous Step
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onOpenChange(false)}
                        className="text-xs text-muted-foreground cursor-pointer"
                      >
                        Cancel
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleNextStep}
                      className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                    >
                      Next Step
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 px-4 text-xs font-semibold gap-1.5 cursor-pointer"
                    onClick={() => setStep(2)}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Previous Step
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-9 px-3 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                      onClick={() => onOpenChange(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9 px-3.5 text-xs font-semibold gap-1.5 cursor-pointer"
                      onClick={handlePrintInvoice}
                    >
                      <Printer className="h-3.5 w-3.5 text-primary" />
                      Print
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9 px-4 text-xs font-semibold cursor-pointer"
                      onClick={handleSaveDraft}
                    >
                      Save draft
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={submitting}
                      className="h-9 px-5 text-xs font-semibold gap-1.5 bg-[#D49A42] hover:bg-[#c48d39] text-white shadow-xs border-0 cursor-pointer"
                      onClick={handleFinalSubmit}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {submitting ? "Issuing Booking..." : "Complete & Issue Invoice"}
                    </Button>
                  </div>
                </>
              )}
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Waiting for Payment Dialog (Shown immediately after Complete & Issue Invoice) */}
      <Dialog
        open={paymentPendingOpen}
        onOpenChange={(next) => {
          if (!next && !markingAsPaid && !payingWithPayni) {
            handleClosePaymentPending();
          }
        }}
      >
        <DialogContent
          className={cn(
            "w-[94vw] p-0 overflow-hidden rounded-2xl border border-border shadow-2xl bg-card transition-all flex flex-col",
            paymentCompleted || showCustomerQr ? "max-w-2xl max-h-[92vh]" : "max-w-lg"
          )}
        >
          {/* Header Banner */}
          <div
            className={cn(
              "p-6 pb-5 border-b border-border/70 text-center flex flex-col items-center justify-center shrink-0 transition-colors",
              paymentCompleted ? "bg-emerald-500/10" : "bg-amber-500/10"
            )}
          >
            <div
              className={cn(
                "flex size-14 items-center justify-center rounded-2xl shadow-xs mb-3 transition-colors",
                paymentCompleted
                  ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                  : "bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30"
              )}
            >
              {paymentCompleted ? (
                <CheckCircle2 className="size-8 stroke-[2.5]" />
              ) : (
                <Clock className="size-8 animate-pulse stroke-[2.5]" />
              )}
            </div>

            <DialogTitle className="text-xl font-bold text-foreground">
              {paymentCompleted ? "Payment Received!" : "Waiting for Payment"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1 max-w-sm">
              {paymentCompleted
                ? `Invoice ${issuedPaymentInfo?.invoiceNumber || ""} has been updated to PAID.`
                : "Tax invoice has been issued. Awaiting customer payment."}
            </DialogDescription>

            {/* Status Pill */}
            <div className="mt-3">
              {paymentCompleted ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  <span className="size-2 rounded-full bg-emerald-500" />
                  Status: PAID
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-400">
                  <span className="size-2 rounded-full bg-amber-500 animate-ping" />
                  Status: ISSUED (Unpaid)
                </span>
              )}
            </div>
          </div>

          {/* Details Body */}
          <div className="p-6 space-y-4 overflow-y-auto max-h-[calc(92vh-140px)]">
            {/* Amount Box */}
            <div className="rounded-xl border border-border bg-muted/30 p-4 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {paymentCompleted ? "Total Amount Paid" : "Total Amount Due"}
              </p>
              <p className="text-3xl font-extrabold font-mono text-foreground mt-1">
                THB {formatNumberThb(issuedPaymentInfo?.amount ?? 0)}
              </p>
            </div>

            {/* Summary Key-Value List */}
            <div className="rounded-xl border border-border bg-card p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">Invoice Number</span>
                <span className="font-mono font-bold text-foreground">
                  {issuedPaymentInfo?.invoiceNumber || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">Customer</span>
                <span className="font-semibold text-foreground">
                  {issuedPaymentInfo?.customerName || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">Due Date</span>
                <span className="font-medium text-foreground">
                  {issuedPaymentInfo?.dueDate ? formatToDmyDate(issuedPaymentInfo.dueDate) : "—"}
                </span>
              </div>
            </div>

            {/* Notice / Guidance Box (Waiting State when QR is not expanded) */}
            {!paymentCompleted && !showCustomerQr && (
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-muted-foreground flex items-start gap-2.5">
                <Sparkles className="size-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  The customer can now pay via the <strong className="text-foreground">Client App</strong> (PromptPay / Card). If paying at the front desk (cash / EDC machine), click <strong className="text-foreground font-semibold">Mark as Paid</strong>. To show, print, or email the payment QR, click <strong className="text-purple-600 dark:text-purple-400 font-semibold">Send QR to Customer</strong> below.
                </p>
              </div>
            )}

            {(paymentCompleted || showCustomerQr) && (
              <>
                {/* 1. Magic Login QR Code Section */}
                <div
                  className={cn(
                    "rounded-2xl border p-5 text-center space-y-3 transition-colors",
                    paymentCompleted
                      ? "border-emerald-500/30 bg-gradient-to-b from-emerald-500/10 via-emerald-500/5 to-transparent"
                      : "border-purple-500/30 bg-gradient-to-b from-purple-500/10 via-purple-500/5 to-transparent"
                  )}
                >
                  <div className="flex items-center justify-center gap-2">
                    <QrCode
                      className={cn(
                        "size-5",
                        paymentCompleted
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-purple-600 dark:text-purple-400"
                      )}
                    />
                    <h4 className="text-sm font-bold text-foreground">
                      {paymentCompleted
                        ? "Customer App Auto-Login QR Code"
                        : "Customer Payment & Auto-Login QR Code"}
                    </h4>
                    <span
                      className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full",
                        paymentCompleted
                          ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                          : "bg-purple-500/20 text-purple-700 dark:text-purple-300"
                      )}
                    >
                      {paymentCompleted
                        ? "No Password / OTP Needed"
                        : "⚡ 60-min Pass • Auto-Login & Pay"}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    {paymentCompleted
                      ? "Customer can scan this QR code directly with their phone camera to open the Customer App login page and automatically sign in immediately."
                      : "Customer can scan this QR code with their phone camera to open this reservation in their Customer Portal and complete payment directly via PromptPay QR or Card."}
                  </p>

                  <div className="flex justify-center py-2">
                    <div
                      className={cn(
                        "light-surface bg-white p-3.5 rounded-2xl border shadow-md inline-block",
                        paymentCompleted
                          ? "border-emerald-500/20"
                          : "border-purple-500/20"
                      )}
                    >
                      {generatingTicket ? (
                        <div className="size-40 flex flex-col items-center justify-center text-xs text-muted-foreground gap-2">
                          <Loader2
                            className={cn(
                              "size-6 animate-spin",
                              paymentCompleted
                                ? "text-emerald-600"
                                : "text-purple-600"
                            )}
                          />
                          <span>Generating pass...</span>
                        </div>
                      ) : (
                        <QRCodeSVG
                          id="magic-login-qr-svg"
                          value={activeMagicLoginUrl}
                          size={160}
                          level="M"
                        />
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                    <span className="text-[11px] text-muted-foreground">
                      ⚡ One-time pass • Valid for 60 minutes
                    </span>
                    <span className="text-border">•</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          activeMagicLoginUrl,
                          paymentCompleted ? "Magic Login Link" : "Payment & Login Link"
                        )
                      }
                      className={cn(
                        "text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer",
                        paymentCompleted
                          ? "text-emerald-600 hover:text-emerald-700"
                          : "text-purple-600 hover:text-purple-700"
                      )}
                    >
                      <Copy className="size-3" />
                      Copy Link
                    </button>
                    <span className="text-border">•</span>
                    <a
                      href={activeMagicLoginUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={cn(
                        "text-[11px] font-semibold inline-flex items-center gap-1",
                        paymentCompleted
                          ? "text-emerald-600 hover:text-emerald-700"
                          : "text-purple-600 hover:text-purple-700"
                      )}
                    >
                      <ExternalLink className="size-3" />
                      Open in New Tab
                    </a>
                  </div>
                </div>

                {/* 2. Customer Credentials Card */}
                <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <div className="flex items-center gap-2">
                      <User className="size-4 text-primary" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Customer Login Credentials
                      </h4>
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      For manual login in Customer Portal
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {/* Customer Name */}
                    <div className="p-2.5 rounded-xl bg-muted/30 border border-border/70 flex flex-col justify-between">
                      <span className="text-[11px] font-medium text-muted-foreground">Name</span>
                      <span className="font-semibold text-foreground truncate mt-0.5">
                        {issuedPaymentInfo?.customerName}
                      </span>
                    </div>

                    {/* Username */}
                    <div className="p-2.5 rounded-xl bg-muted/30 border border-border/70 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="text-[11px] font-medium text-muted-foreground block">Username</span>
                        <span className="font-mono font-bold text-foreground truncate block mt-0.5">
                          {issuedPaymentInfo?.username || "—"}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
                        onClick={() => handleCopyText(issuedPaymentInfo?.username || "", "Username")}
                      >
                        <Copy className="size-3.5" />
                      </Button>
                    </div>

                    {/* Email */}
                    <div className="p-2.5 rounded-xl bg-muted/30 border border-border/70 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="text-[11px] font-medium text-muted-foreground block">Email</span>
                        <span className="font-semibold text-foreground truncate block mt-0.5">
                          {issuedPaymentInfo?.email || "—"}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
                        onClick={() => handleCopyText(issuedPaymentInfo?.email || "", "Email")}
                      >
                        <Copy className="size-3.5" />
                      </Button>
                    </div>

                    {/* Password */}
                    <div className="p-2.5 rounded-xl bg-muted/30 border border-border/70 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="text-[11px] font-medium text-muted-foreground block">Password</span>
                        <span className="font-mono font-bold text-foreground truncate block mt-0.5">
                          {issuedPaymentInfo?.password ? (
                            showPassword ? (
                              issuedPaymentInfo.password
                            ) : (
                              "••••••••••••"
                            )
                          ) : (
                            <span className="text-muted-foreground italic font-sans font-normal text-[11px]">
                              Existing account password
                            </span>
                          )}
                        </span>
                      </div>
                      {issuedPaymentInfo?.password && (
                        <div className="flex items-center gap-0.5 shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-foreground"
                            onClick={() => setShowPassword((prev) => !prev)}
                          >
                            {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-foreground"
                            onClick={() => handleCopyText(issuedPaymentInfo?.password || "", "Password")}
                          >
                            <Copy className="size-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* LINE Account */}
                    <div className="p-2.5 rounded-xl bg-muted/30 border border-border/70 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5 block">
                          <span className="inline-block size-2 rounded-full bg-[#06C755]" />
                          Customer LINE ID
                        </span>
                        <span className="font-semibold text-foreground truncate block mt-0.5">
                          {issuedPaymentInfo?.lineId ? (
                            <span className="text-[#06C755] font-mono text-xs">{issuedPaymentInfo.lineId}</span>
                          ) : (
                            <span className="text-muted-foreground italic font-sans font-normal text-[11px]">
                              Not provided
                            </span>
                          )}
                        </span>
                      </div>
                      {issuedPaymentInfo?.lineId && (
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-6 text-[10px] px-2 gap-1 text-[#06C755] border-[#06C755]/30 hover:bg-[#06C755]/10 cursor-pointer"
                            onClick={() => handleOpenCustomerLineProfile(issuedPaymentInfo.lineId)}
                            title="Open Customer Profile in LINE directly"
                          >
                            <ExternalLink className="size-3" />
                            Open Profile
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-6 text-muted-foreground hover:text-foreground cursor-pointer"
                            onClick={() => handleCopyText(issuedPaymentInfo.lineId || "", "LINE ID")}
                            title="Copy LINE ID"
                          >
                            <Copy className="size-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3. Action Dispatcher Buttons */}
                <div className="space-y-2 pt-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Share Credentials & Access Pass
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {/* Print Pass Button */}
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 text-xs font-semibold gap-1.5 border-border hover:bg-muted/80 text-foreground cursor-pointer"
                      onClick={handlePrintCustomerPass}
                    >
                      <Printer className="size-4 text-primary" />
                      Print Slip & QR
                    </Button>

                    {/* Send Email Button */}
                    <Button
                      type="button"
                      variant="outline"
                      disabled={sendingEmail}
                      className={cn(
                        "h-10 text-xs font-semibold gap-1.5 border-border hover:bg-muted/80 cursor-pointer",
                        credentialsSentEmail ? "text-emerald-600 border-emerald-500/40" : "text-foreground"
                      )}
                      onClick={handleSendCredentialsEmail}
                    >
                      {sendingEmail ? (
                        <>
                          <Loader2 className="size-4 animate-spin text-blue-600" />
                          Sending...
                        </>
                      ) : credentialsSentEmail ? (
                        <>
                          <Check className="size-4 text-emerald-600" />
                          Email Sent ✓
                        </>
                      ) : (
                        <>
                          <Mail className="size-4 text-blue-600" />
                          Send via Email
                        </>
                      )}
                    </Button>

                    {/* Share via LINE Button */}
                    <Button
                      type="button"
                      variant="outline"
                      disabled={sendingLine}
                      className={cn(
                        "h-10 text-xs font-semibold gap-1.5 border-border hover:bg-muted/80 cursor-pointer text-[#06C755] hover:text-[#05A344] hover:border-[#06C755]/40",
                        credentialsSentLine && "border-[#06C755]/50 bg-[#06C755]/5"
                      )}
                      onClick={handleShareLineDirect}
                    >
                      {sendingLine ? (
                        <>
                          <Loader2 className="size-4 animate-spin text-[#06C755]" />
                          Sending...
                        </>
                      ) : credentialsSentLine ? (
                        <>
                          <Check className="size-4 text-[#06C755]" />
                          LINE Shared ✓
                        </>
                      ) : (
                        <>
                          <Share2 className="size-4 text-[#06C755]" />
                          Share via LINE
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Action Footer */}
          <div className="p-6 pt-0 space-y-2 shrink-0 border-t border-border/60 mt-auto bg-card">
            {!paymentCompleted ? (
              <>
                <div className="flex flex-col gap-2">
                  {/* Primary Action: Send/Show QR to Customer */}
                  <Button
                    type="button"
                    size="lg"
                    disabled={markingAsPaid || payingWithPayni}
                    className={cn(
                      "w-full h-11 text-xs sm:text-sm font-bold gap-2 shadow-xs cursor-pointer transition-all",
                      showCustomerQr
                        ? "bg-purple-600 hover:bg-purple-700 text-white border-0"
                        : "bg-purple-600 hover:bg-purple-700 text-white border-0"
                    )}
                    onClick={() => setShowCustomerQr((prev) => !prev)}
                  >
                    <QrCode className="size-4 shrink-0" />
                    <span className="truncate">
                      {showCustomerQr ? "Hide QR Code" : "Send QR to Customer"}
                    </span>
                  </Button>

                  {/* Secondary Actions: 2 columns for Payni Checkout & Front Desk Mark as Paid */}
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      size="default"
                      disabled={markingAsPaid || payingWithPayni}
                      className="h-10 text-xs sm:text-sm font-semibold gap-1.5 bg-[#0284c7] hover:bg-[#0369a1] text-white shadow-xs border-0 cursor-pointer min-w-0"
                      onClick={handlePayWithPayni}
                    >
                      {payingWithPayni ? (
                        <>
                          <Loader2 className="size-3.5 animate-spin shrink-0" />
                          <span className="truncate">Opening...</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="size-3.5 stroke-[2.5] shrink-0" />
                          <span className="truncate">Pay with Payni</span>
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      size="default"
                      disabled={markingAsPaid || payingWithPayni}
                      className="h-10 text-xs sm:text-sm font-semibold gap-1.5 bg-[#D49A42] hover:bg-[#c48d39] text-white shadow-xs border-0 cursor-pointer min-w-0"
                      onClick={handleMarkAsPaid}
                    >
                      {markingAsPaid ? (
                        <>
                          <Loader2 className="size-3.5 animate-spin shrink-0" />
                          <span className="truncate">Updating...</span>
                        </>
                      ) : (
                        <>
                          <Check className="size-3.5 stroke-[3] shrink-0" />
                          <span className="truncate">Mark as Paid</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={markingAsPaid || payingWithPayni}
                  className="w-full text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  onClick={handleClosePaymentPending}
                >
                  Close (Customer will pay via Client App)
                </Button>
              </>
            ) : (
              <Button
                type="button"
                size="lg"
                className="w-full h-11 text-sm font-bold gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs border-0 cursor-pointer"
                onClick={handleClosePaymentPending}
              >
                <Check className="size-4 stroke-[3]" />
                Done
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>



      {/* Full-Page Workspace Popup Editor Sheet (Matching RichTextWorkspaceSheet in Rent) */}
      <RichTextWorkspaceSheet
        open={workspaceModalOpen}
        onOpenChange={setWorkspaceModalOpen}
        title="Edit Booking Contract Agreement"
        value={customDocumentText}
        onChange={(html) => {
          setCustomDocumentText(html);
          setIsDocumentEdited(true);
        }}
        placeholder="Write your contract terms..."
        pdfPreview={pdfPreviewConfig}
      />
    </>
  );
}
