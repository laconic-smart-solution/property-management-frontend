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
  Clock,
  Copy,
  ExternalLink,
  FileCode2,
  FileText,
  Maximize2,
  PenLine,
  RotateCcw,
  Sparkles,
  Tag,
  User,
} from "lucide-react";
import { LilyUserCombobox } from "./LilyUserCombobox";
import {
  CustomerIdentificationSection,
  type CustomerIdentificationMode,
  type WalkInCustomerData,
} from "./CustomerIdentificationSection";
import { generateSecurePassword } from "./walk-in-customer.utils";
import { PrtyUnitMultiSelect, type SelectedUnitItem } from "./PrtyUnitMultiSelect";
import { DayScheduleCard, type DayScheduleItem } from "./DayScheduleCard";
import type { LilyUserDto } from "../shared/types/lily-user.types";

export interface InitialUnitInput {
  id?: number | string | null;
  unitId?: number | string | null;
  unitRef?: string;
  name?: string;
  code?: string;
}

export interface CustomerBookingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  initialUnit?: InitialUnitInput | null;
  initialDate?: string | null;
  initialStartTime?: string | null;
  initialEndTime?: string | null;
}

export const BOOKING_TEMPLATE_OPTIONS = [
  {
    value: "FACILITY_ROOM_BOOKING_AGREEMENT",
    label: "Facility & Room Booking Agreement (Standard)",
  },
  {
    value: "EVENT_VENUE_CONTRACT",
    label: "Event Venue & Multi-Room Usage Contract",
  },
  {
    value: "COWORKING_DAY_PASS",
    label: "Coworking Space & Day Pass Service Agreement",
  },
  {
    value: "MEETING_ROOM_RESERVATION",
    label: "Meeting Room Reservation & Boardroom Agreement",
  },
  {
    value: "NO_TEMPLATE",
    label: "No additional form template (Skip)",
  },
];

function getDatesInRange(startIso: string, endIso: string): string[] {
  if (!startIso) return [];
  if (!endIso || endIso < startIso) return [startIso];
  const start = new Date(startIso + "T00:00:00");
  const end = new Date(endIso + "T00:00:00");
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) {
    return [startIso];
  }
  const dates: string[] = [];
  const cur = new Date(start);
  let guard = 0;
  while (cur <= end && guard < 60) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
    guard++;
  }
  return dates;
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
}: CustomerBookingFormDialogProps) {
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Wizard Step (1: Booking Details & Schedule, 2: Booking Contract & Agreement, 3: Tax Invoice)
  const [step, setStep] = useState<1 | 2 | 3>(1);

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
  });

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
  const [defaultStartTime, setDefaultStartTime] = useState(initialStartTime?.trim() || "09:00");
  const [defaultEndTime, setDefaultEndTime] = useState(initialEndTime?.trim() || "17:00");
  const [defaultUnits, setDefaultUnits] = useState<SelectedUnitItem[]>([]);

  // Per-Day Custom Schedule State
  const [isCustomSchedule, setIsCustomSchedule] = useState(false);
  const [daySchedules, setDaySchedules] = useState<DayScheduleItem[]>([]);

  // Contract Template State (Step 2)
  const [selectedTemplate, setSelectedTemplate] = useState<string>("FACILITY_ROOM_BOOKING_AGREEMENT");
  const [customDocumentText, setCustomDocumentText] = useState<string>("");
  const [isDocumentEdited, setIsDocumentEdited] = useState(false);
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [tempWorkspaceText, setTempWorkspaceText] = useState<string>("");
  const [customerAgreedTerms, setCustomerAgreedTerms] = useState(true);

  // Invoice State (Step 3) - Full interactive data structure matching Billing & Payment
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
      name: "Walk-in Guest",
      taxId: "",
      phone: "+66 81 234 5678",
      address: "198 Sukhumvit Soi 21, Asoke, Bangkok",
    },
    document: {
      documentTitleTh: "ใบกำกับภาษี / Tax invoice",
      documentTitleEn: "Tax invoice",
      documentDate: formatToDmyDate(new Date()),
      taxInvoiceNumber: `INV-BK-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
      dueDate: formatToDmyDate(new Date()),
      documentLabel: "Original tax invoice / Receipt",
      linkedBookingReference: `BK-${new Date().getFullYear()}`,
    },
    items: [
      {
        id: "line-1",
        no: 1,
        description: "Facility Room Booking Reservation",
        descriptionDetails: "Schedule: 09:00 – 17:00",
        note: "Standard terms and conditions apply",
        referenceInvoice: "",
        quantity: 1,
        unit: "slot",
        unitPrice: 600,
        amount: 600,
      },
    ],
    discountKind: "fixed",
    discount: 0,
    discountPercentage: 0,
    vatEnabled: "yes",
    vatPercent: 7,
    subtotal: 600,
    beforeVat: 600,
    vatAmount: 42,
    grandTotal: 642,
    remarks: {
      withholdingTaxNoteTh: "หักภาษี ณ ที่จ่าย 3% ตามมาตรา 3 เตรส",
      withholdingTaxNoteEn: "Withholding tax 3% per Section 3 Trez",
      paymentInstructionTh: "ชำระภายใน 15 วันนับจากวันที่ใบกำกับภาษี",
      bankAccountDetails: "Bangkok Bank: 170-2-98421-9 (ZenicHub Co., Ltd.)",
    },
    signatures: {
      customerDate: formatToDmyDate(new Date()),
      accountantDate: formatToDmyDate(new Date()),
      approvedByDate: formatToDmyDate(new Date()),
    },
    templateRevision: "Rev. 2026.1",
  }));
  const [submitting, setSubmitting] = useState(false);
  const [unitRatePerSlot, setUnitRatePerSlot] = useState<number>(600);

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
      return dateList.map((d) => {
        const existing = prevMap.get(d);
        if (existing) return existing;
        return {
          date: d,
          startTime: defaultStartTime,
          endTime: defaultEndTime,
          selectedUnits: [...defaultUnits],
        };
      });
    });
  }, [dateList.join("|")]);

  // Preselect initial unit and initial dates when dialog opens
  useEffect(() => {
    if (!open) return;
    setStep(1);
    if (initialUnit) {
      const rawId = initialUnit.id ?? initialUnit.unitId;
      if (rawId != null) {
        const preselected: SelectedUnitItem = {
          id: Number(rawId),
          unitRef: initialUnit.unitRef || String(rawId),
          name: initialUnit.name || `Unit #${rawId}`,
          code: initialUnit.code,
        };
        setDefaultUnits([preselected]);
        setDaySchedules((prev) =>
          prev.map((s) => ({
            ...s,
            selectedUnits: [preselected],
          }))
        );
      }
    }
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
    if (initialStartTime?.trim()) setDefaultStartTime(initialStartTime.trim());
    if (initialEndTime?.trim()) setDefaultEndTime(initialEndTime.trim());
  }, [open, initialUnit, initialDate, initialStartTime, initialEndTime]);

  // Handle Default Time Updates
  const handleDefaultStartTimeChange = (val: string) => {
    setDefaultStartTime(val);
    if (!isCustomSchedule) {
      setDaySchedules((prev) => prev.map((s) => ({ ...s, startTime: val })));
    }
  };

  const handleDefaultEndTimeChange = (val: string) => {
    setDefaultEndTime(val);
    if (!isCustomSchedule) {
      setDaySchedules((prev) => prev.map((s) => ({ ...s, endTime: val })));
    }
  };

  // Handle Default Units Updates
  const handleDefaultUnitsChange = (units: SelectedUnitItem[]) => {
    setDefaultUnits(units);
    if (!isCustomSchedule) {
      setDaySchedules((prev) => prev.map((s) => ({ ...s, selectedUnits: [...units] })));
    }
  };

  // Handle individual day schedule updates
  const handleUpdateDaySchedule = (idx: number, updated: DayScheduleItem) => {
    setDaySchedules((prev) => {
      const next = [...prev];
      next[idx] = updated;
      return next;
    });
  };

  const handleCopyDay1ToAll = () => {
    if (daySchedules.length === 0) return;
    const first = daySchedules[0];
    if (!first) return;
    setDaySchedules((prev) =>
      prev.map((s, idx) =>
        idx === 0
          ? s
          : {
              ...s,
              startTime: first.startTime,
              endTime: first.endTime,
              selectedUnits: [...first.selectedUnits],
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
        selectedUnits: [...defaultUnits],
      }))
    );
    showToast.info({
      title: "Reset Schedule",
      description: "All dates restored to default time slot and unit selections.",
    });
  };

  // Compute Active Schedule Entries & Units
  const activeScheduleEntries = useMemo(() => {
    const list: Array<{
      date: string;
      unit: SelectedUnitItem;
      startTime: string;
      endTime: string;
    }> = [];

    if (!isCustomSchedule) {
      for (const d of dateList) {
        for (const u of defaultUnits) {
          list.push({
            date: d,
            unit: u,
            startTime: defaultStartTime,
            endTime: defaultEndTime,
          });
        }
      }
    } else {
      for (const ds of daySchedules) {
        for (const u of ds.selectedUnits) {
          list.push({
            date: ds.date,
            unit: u,
            startTime: ds.startTime,
            endTime: ds.endTime,
          });
        }
      }
    }
    return list;
  }, [isCustomSchedule, dateList, defaultUnits, defaultStartTime, defaultEndTime, daySchedules]);

  const totalSlotsCount = activeScheduleEntries.length;

  // Invoice Financial Calculations
  const rawSubtotal = totalSlotsCount * unitRatePerSlot;
  const discountVal = invoiceData.discount;
  const beforeVat = invoiceData.beforeVat;
  const vatAmount = invoiceData.vatAmount;
  const grandTotal = invoiceData.grandTotal;
  const includeVat = invoiceData.vatEnabled === "yes";

  // Build Default Contract Document HTML
  const defaultDocumentContent = useMemo(() => {
    const custName = customerDisplayName;
    const custEmail = customerEmail;
    const custPhone = customerPhone;
    const agreementDateStr = formatLongReadableDate(new Date());
    const startReadable = formatLongReadableDate(startDate);
    const endReadable = formatLongReadableDate(endDate);
    const taxIdDisplay = selectedUser
      ? `0-1055-67${selectedUser.id.toString().padStart(3, "0")}-78-9`
      : "0-1055-67000-00-0";

    const scheduleRowsHtml = activeScheduleEntries.length > 0
      ? activeScheduleEntries
          .map(
            (entry, i) =>
              `<tr>
                <td style="border: 1px solid #ddd; padding: 6px 10px; text-align: center;">${i + 1}</td>
                <td style="border: 1px solid #ddd; padding: 6px 10px;">${entry.date}</td>
                <td style="border: 1px solid #ddd; padding: 6px 10px;"><strong>${entry.unit.name}</strong> ${entry.unit.code ? `(${entry.unit.code})` : ""}</td>
                <td style="border: 1px solid #ddd; padding: 6px 10px;">${entry.startTime} – ${entry.endTime}</td>
              </tr>`
          )
          .join("")
      : `<tr><td colspan="4" style="border: 1px solid #ddd; padding: 8px; text-align: center; color: #888;">No unit schedules selected</td></tr>`;

    if (selectedTemplate === "EVENT_VENUE_CONTRACT") {
      return `<h2>EVENT VENUE &amp; MULTI-ROOM USAGE CONTRACT</h2>
<p><strong>Contract Reference:</strong> BK-EVT-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}<br/>
<strong>Agreement Date:</strong> ${agreementDateStr}</p>
<p>This Event Venue Contract (&ldquo;<strong>Agreement</strong>&rdquo;) is entered into by and between:</p>
<p><strong>Venue Operator / Host:</strong><br/>
Name: ZenicHub Co., Ltd.<br/>
Address: 170/72 Ocean Tower 1, 23rd Floor, New Ratchadaphisek Rd., Khlong Toei, Bangkok 10110 Thailand<br/>
Tax ID: 0-1055-67015-78-9 &middot; Contact: +66 2 261 2430 &middot; info@zenichub.com</p>
<p><strong>Event Organizer / Customer:</strong><br/>
Name: ${custName}<br/>
Contact: ${custPhone} &middot; ${custEmail}<br/>
Address: Bangkok, Thailand</p>
<h2>1. Event Schedule &amp; Reserved Units</h2>
<p>The Operator grants the Customer exclusive temporary access to the following rooms and time slots:</p>
<table style="width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px;">
  <thead>
    <tr style="background-color: #f3f4f6; text-align: left;">
      <th style="border: 1px solid #ddd; padding: 6px 10px; width: 40px; text-align: center;">#</th>
      <th style="border: 1px solid #ddd; padding: 6px 10px;">Date</th>
      <th style="border: 1px solid #ddd; padding: 6px 10px;">Reserved Unit</th>
      <th style="border: 1px solid #ddd; padding: 6px 10px;">Time Window</th>
    </tr>
  </thead>
  <tbody>
    ${scheduleRowsHtml}
  </tbody>
</table>
<h2>2. Financial Terms &amp; Consideration</h2>
<p><strong>Total Schedule Slots:</strong> ${totalSlotsCount} slot(s)<br/>
<strong>Base Fee per Slot:</strong> THB ${formatNumberThb(unitRatePerSlot)}<br/>
<strong>Total Venue Fee:</strong> THB ${formatNumberThb(rawSubtotal)} (${includeVat ? "Exclusive of 7% VAT" : "VAT Exempt"})<br/>
<strong>Deposit &amp; Payment Due:</strong> Payable upon reservation confirmation.</p>
<h2>3. Event Rules, Overtime &amp; Cleanliness</h2>
<p>The Customer agrees to adhere to sound pollution guidelines (quiet hours after 22:00), building security protocols, and fire safety regulations. Any overtime exceeding 15 minutes shall be charged at standard hourly rates.</p>`;
    }

    if (selectedTemplate === "COWORKING_DAY_PASS") {
      return `<h2>COWORKING SPACE &amp; DAY PASS SERVICE AGREEMENT</h2>
<p><strong>Agreement Reference:</strong> BK-CWK-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}<br/>
<strong>Agreement Date:</strong> ${agreementDateStr}</p>
<p><strong>Service Provider:</strong> ZenicHub Co., Ltd. (Ocean Tower 1, Khlong Toei, Bangkok)<br/>
<strong>Member / Guest:</strong> ${custName} (${custEmail} &middot; ${custPhone})</p>
<h2>1. Workspace Access Details</h2>
<p>The Member is granted Day Pass access to dedicated flex desks and facilities for the following periods:</p>
<p><strong>Access Period:</strong> ${startReadable} to ${endReadable} (${totalSlotsCount} total pass sessions)</p>
<table style="width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px;">
  <thead>
    <tr style="background-color: #f3f4f6; text-align: left;">
      <th style="border: 1px solid #ddd; padding: 6px 10px; width: 40px; text-align: center;">#</th>
      <th style="border: 1px solid #ddd; padding: 6px 10px;">Date</th>
      <th style="border: 1px solid #ddd; padding: 6px 10px;">Workspace Area</th>
      <th style="border: 1px solid #ddd; padding: 6px 10px;">Hours</th>
    </tr>
  </thead>
  <tbody>
    ${scheduleRowsHtml}
  </tbody>
</table>
<h2>2. Amenities &amp; Inclusions</h2>
<p>Pass includes high-speed fiber internet, access to pantry refreshments, basic printing credits, and access to communal lounge areas during booked hours.</p>`;
    }

    if (selectedTemplate === "MEETING_ROOM_RESERVATION") {
      return `<h2>MEETING ROOM RESERVATION &amp; SERVICE AGREEMENT</h2>
<p><strong>Reservation Reference:</strong> BK-MR-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}<br/>
<strong>Reservation Date:</strong> ${agreementDateStr}</p>
<p><strong>Facility Host:</strong> ZenicHub Co., Ltd. (170/72 Ocean Tower 1, Bangkok)<br/>
<strong>Client / Company:</strong> ${custName} (${custEmail})</p>
<h2>1. Meeting Room Booking Schedule</h2>
<table style="width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px;">
  <thead>
    <tr style="background-color: #f3f4f6; text-align: left;">
      <th style="border: 1px solid #ddd; padding: 6px 10px; width: 40px; text-align: center;">#</th>
      <th style="border: 1px solid #ddd; padding: 6px 10px;">Date</th>
      <th style="border: 1px solid #ddd; padding: 6px 10px;">Meeting Room</th>
      <th style="border: 1px solid #ddd; padding: 6px 10px;">Duration Slot</th>
    </tr>
  </thead>
  <tbody>
    ${scheduleRowsHtml}
  </tbody>
</table>
<h2>2. Equipment &amp; Video Conferencing</h2>
<p>Standard setup includes 4K presentation display, HDMI/Wireless screen sharing, conference audio system, and whiteboard accessories.</p>`;
    }

    // Default: FACILITY_ROOM_BOOKING_AGREEMENT
    return `<h2>FACILITY &amp; ROOM BOOKING AGREEMENT</h2>
<p><strong>Agreement Reference:</strong> BK-STD-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}<br/>
<strong>Agreement Date:</strong> ${agreementDateStr}</p>
<p>This Facility Booking Agreement (&ldquo;<strong>Agreement</strong>&rdquo;) is entered into by and between:</p>
<p><strong>Property Host / Service Provider:</strong><br/>
Name: ZenicHub Co., Ltd.<br/>
Address: 170/72 Ocean Tower 1, 23rd Floor, New Ratchadaphisek Rd., Khlong Toei, Khlong Toei, Bangkok 10110 Thailand<br/>
Tax ID: 0-1055-67015-78-9 &middot; Tel: 022612430 &middot; Email: info@zenichub.com</p>
<p><strong>Guest / Customer:</strong><br/>
Name: ${custName}<br/>
Email: ${custEmail}<br/>
Phone: ${custPhone}<br/>
Tax ID: ${taxIdDisplay}</p>
<h2>1. Reserved Facility &amp; Unit Schedule</h2>
<p>The Service Provider agrees to provide temporary reservation and access to the following units for the designated time slots:</p>
<table style="width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px;">
  <thead>
    <tr style="background-color: #f3f4f6; text-align: left;">
      <th style="border: 1px solid #ddd; padding: 6px 10px; width: 40px; text-align: center;">#</th>
      <th style="border: 1px solid #ddd; padding: 6px 10px;">Date</th>
      <th style="border: 1px solid #ddd; padding: 6px 10px;">Unit Name</th>
      <th style="border: 1px solid #ddd; padding: 6px 10px;">Time Slot</th>
    </tr>
  </thead>
  <tbody>
    ${scheduleRowsHtml}
  </tbody>
</table>
<h2>2. Agreed Pricing &amp; Billing Summary</h2>
<p><strong>Total Scheduled Slots:</strong> ${totalSlotsCount} slot(s)<br/>
<strong>Rate per Slot:</strong> THB ${formatNumberThb(unitRatePerSlot)}<br/>
<strong>Subtotal Amount:</strong> THB ${formatNumberThb(rawSubtotal)}<br/>
<strong>Grand Total (incl. VAT):</strong> THB ${formatNumberThb(grandTotal)}</p>
<h2>3. General Terms &amp; Conditions</h2>
<p>1. <strong>Access:</strong> Guests must present valid identification or access badge at security reception upon arrival.<br/>
2. <strong>Cancellation:</strong> Cancellations made at least 24 hours prior to the start time are eligible for full credit.<br/>
3. <strong>Damage &amp; Liability:</strong> The Customer is responsible for any damage caused to property, furniture, or equipment during the booking window.</p>`;
  }, [
    selectedTemplate,
    customerDisplayName,
    customerEmail,
    customerPhone,
    selectedUser,
    startDate,
    endDate,
    activeScheduleEntries,
    totalSlotsCount,
    unitRatePerSlot,
    rawSubtotal,
    grandTotal,
    includeVat,
  ]);

  // Sync customDocumentText whenever template or dependencies change unless edited
  useEffect(() => {
    if (!isDocumentEdited) {
      setCustomDocumentText(defaultDocumentContent);
    }
  }, [defaultDocumentContent, isDocumentEdited]);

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
    setDefaultStartTime("09:00");
    setDefaultEndTime("17:00");
    setDefaultUnits([]);
    setIsCustomSchedule(false);
    setDaySchedules([]);
    setSelectedTemplate("FACILITY_ROOM_BOOKING_AGREEMENT");
    setIsDocumentEdited(false);
    setCustomerAgreedTerms(true);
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
        ? activeScheduleEntries.map((entry, idx) => ({
            id: `line-${idx + 1}-${entry.date}`,
            no: idx + 1,
            description: `Facility Booking: ${entry.unit.name}${entry.unit.code ? ` (${entry.unit.code})` : ""}`,
            descriptionDetails: `Schedule: ${entry.date} (${entry.startTime} – ${entry.endTime})`,
            note: "Room booking reservation slot",
            referenceInvoice: invoiceData.document.taxInvoiceNumber,
            quantity: 1,
            unit: "slot",
            unitPrice: unitRatePerSlot,
            amount: unitRatePerSlot,
          }))
        : [
            {
              id: "line-default-1",
              no: 1,
              description: "Facility Room Booking Reservation",
              descriptionDetails: `Period: ${startDate} to ${endDate}`,
              note: "Standard terms and conditions apply",
              referenceInvoice: invoiceData.document.taxInvoiceNumber,
              quantity: 1,
              unit: "booking",
              unitPrice: rawSubtotal || 600,
              amount: rawSubtotal || 600,
            },
          ];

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
        linkedBookingReference: `BK-${startDate.replace(/-/g, "")}`,
      },
      items: lines,
      subtotal: totals.subtotal,
      beforeVat: totals.beforeVat,
      vatAmount: totals.vatAmount,
      grandTotal: totals.grandTotal,
    }));
  };

  const handleNextStep = () => {
    if (step === 1) {
      if (validateStep1()) setStep(2);
    } else if (step === 2) {
      if (validateStep2()) {
        syncInvoiceWithBookingState();
        setStep(3);
      }
    }
  };

  const handlePrevStep = () => {
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
  };

  const handleSaveDraft = () => {
    showToast.success({
      title: "Booking Draft Saved",
      description: `Draft for ${invoiceData.customer.name} (${invoiceData.document.taxInvoiceNumber}) saved as Lily draft.`,
    });
  };

  const handleFinalSubmit = () => {
    if (!validateStep1() || !validateStep2()) return;

    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      showToast.success({
        title: "Booking Contract & Invoice Issued!",
        description: `Successfully generated Booking Contract & Tax Invoice ${invoiceData.document.taxInvoiceNumber} for ${invoiceData.items.length} line item(s).`,
      });
      resetForm();
      onOpenChange(false);
      onSuccess?.();
    }, 600);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl w-[96vw] h-[90vh] max-h-[92vh] overflow-hidden flex flex-col p-0 bg-background sm:rounded-2xl border border-border shadow-2xl transition-all duration-300">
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
                {step === 3 ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 px-3.5 text-xs font-semibold"
                      onClick={handleSaveDraft}
                    >
                      Save draft
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={submitting}
                      className="h-8 px-4 text-xs font-semibold bg-[#D49A42] hover:bg-[#c48d39] text-white shadow-xs border-0"
                      onClick={handleFinalSubmit}
                    >
                      {submitting ? "Issuing..." : "Review & issue"}
                    </Button>
                  </>
                ) : (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                    Step {step} of 3
                  </span>
                )}
              </div>
            </div>
          </DialogHeader>

          {/* Fixed 3-Step Wizard Stepper Navigation Indicator */}
          <div className="shrink-0 border-b border-border bg-card px-6 py-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              {/* Step 1 Button */}
              <button
                type="button"
                onClick={() => setStep(1)}
                className={cn(
                  "flex flex-1 items-center gap-2.5 text-left rounded-lg p-1.5 -m-1.5 transition-all cursor-pointer hover:bg-muted/60 focus-visible:outline-none",
                  step === 1 && "bg-primary/5"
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
                onClick={() => {
                  if (validateStep1()) setStep(2);
                }}
                className={cn(
                  "flex flex-1 items-center gap-2.5 text-left rounded-lg p-1.5 -m-1.5 transition-all cursor-pointer hover:bg-muted/60 focus-visible:outline-none",
                  step === 2 && "bg-primary/5"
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
                onClick={() => {
                  if (validateStep1() && validateStep2()) setStep(3);
                }}
                className={cn(
                  "flex flex-1 items-center gap-2.5 text-left rounded-lg p-1.5 -m-1.5 transition-all cursor-pointer hover:bg-muted/60 focus-visible:outline-none sm:justify-end",
                  step === 3 && "bg-primary/5"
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
            <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-6">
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
                      <Input
                        id="book-start-date"
                        type="date"
                        value={startDate}
                        onChange={(e) => {
                          const newStart = e.target.value;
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
                        required
                        className="bg-background"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="book-end-date" className="text-xs text-muted-foreground">
                        End Date
                      </Label>
                      <Input
                        id="book-end-date"
                        type="date"
                        min={startDate}
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        required
                        className="bg-background"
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

                {/* Schedules Mode: Single-Day vs Multi-Day */}
                {!isMultiDay ? (
                  /* Single Day Setup */
                  <div className="rounded-lg border border-border bg-card p-4 space-y-4 shadow-xs">
                    <div className="font-medium text-foreground text-sm flex items-center gap-2 border-b border-border pb-2">
                      <Clock className="h-4 w-4 text-primary" />
                      Single Day Time &amp; Unit Selection
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="single-start" className="text-xs text-muted-foreground">
                          Start Time
                        </Label>
                        <Input
                          id="single-start"
                          type="time"
                          value={defaultStartTime}
                          onChange={(e) => handleDefaultStartTimeChange(e.target.value)}
                          className="h-9"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="single-end" className="text-xs text-muted-foreground">
                          End Time
                        </Label>
                        <Input
                          id="single-end"
                          type="time"
                          value={defaultEndTime}
                          onChange={(e) => handleDefaultEndTimeChange(e.target.value)}
                          className="h-9"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                        Select Units (Multiple allowed)
                      </Label>
                      <PrtyUnitMultiSelect
                        selectedUnits={defaultUnits}
                        onChange={handleDefaultUnitsChange}
                        placeholder="Select one or more units..."
                      />
                    </div>
                  </div>
                ) : (
                  /* Multi Day Setup */
                  <div className="space-y-4">
                    <div className="rounded-lg border border-border bg-card p-4 space-y-4 shadow-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
                        <div>
                          <h4 className="font-medium text-foreground text-sm flex items-center gap-2">
                            <Clock className="h-4 w-4 text-primary" />
                            Multi-Day Schedule Settings
                          </h4>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {isCustomSchedule
                              ? "Customized per-day schedules are active."
                              : "Unified times and units applied across all days in range."}
                          </p>
                        </div>

                        <Button
                          type="button"
                          variant={isCustomSchedule ? "outline" : "default"}
                          size="sm"
                          onClick={() => setIsCustomSchedule(!isCustomSchedule)}
                          className="shrink-0 flex items-center gap-1.5 text-xs font-medium"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          {isCustomSchedule ? "Collapse Custom Schedules" : "Customize Schedule Per Day"}
                        </Button>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">Default Start Time</Label>
                          <Input
                            type="time"
                            value={defaultStartTime}
                            onChange={(e) => handleDefaultStartTimeChange(e.target.value)}
                            className="h-9"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">Default End Time</Label>
                          <Input
                            type="time"
                            value={defaultEndTime}
                            onChange={(e) => handleDefaultEndTimeChange(e.target.value)}
                            className="h-9"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                          Default Units (Applied across days)
                        </Label>
                        <PrtyUnitMultiSelect
                          selectedUnits={defaultUnits}
                          onChange={handleDefaultUnitsChange}
                          placeholder="Choose default units for all days..."
                        />
                      </div>
                    </div>

                    {isCustomSchedule && (
                      <div className="space-y-3 pt-2">
                        <div className="flex items-center justify-between px-1">
                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Daily Schedule Breakdown ({daySchedules.length} Days)
                          </h4>
                          <div className="flex items-center gap-2">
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
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={handleResetToDefaults}
                              className="h-7 text-xs flex items-center gap-1"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Reset All
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {daySchedules.map((schedule, idx) => (
                            <DayScheduleCard
                              key={schedule.date}
                              dayIndex={idx}
                              schedule={schedule}
                              onChange={(updated) => handleUpdateDaySchedule(idx, updated)}
                            />
                          ))}
                        </div>
                      </div>
                    )}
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
                      value={selectedTemplate}
                      onChange={(e) => {
                        setSelectedTemplate(e.target.value);
                        setIsDocumentEdited(false);
                      }}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      {BOOKING_TEMPLATE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 2. Additional Form / Live Preview Card (Photo Card 2) */}
                {selectedTemplate !== "NO_TEMPLATE" ? (
                  <div className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-2xs space-y-4">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">Additional form</h3>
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
