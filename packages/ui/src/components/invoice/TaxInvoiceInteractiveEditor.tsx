import React, { useCallback, useId, useMemo, useRef, useState } from "react";
import {
  Building2,
  Calculator,
  FileText,
  ImageIcon,
  ListOrdered,
  PenLine,
  Plus,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../ui/accordion";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { cn } from "../../lib/utils";

export function ZenicHubLogo({ className = "h-11 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <text
        x="12"
        y="40"
        fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
        fontSize="38"
        fontWeight="600"
        fill="#2563EB"
        letterSpacing="-0.5px"
      >
        Zenic
      </text>
      <text
        x="112"
        y="40"
        fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
        fontSize="38"
        fontWeight="500"
        fill="#D97706"
        letterSpacing="-0.5px"
      >
        hub
      </text>
      <path
        d="M 119 16 L 119 9 M 114 9 L 124 9"
        stroke="#D97706"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

import type {
  DiscountKind,
  TaxInvoiceFullData,
  TaxInvoiceLineItem,
  TaxInvoicePreviewNavTarget,
} from "./types";
import {
  computeTaxInvoiceTotals,
  lineAmount,
  roundMoney,
} from "./totals";

function formatThb(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "0.00";
  return new Intl.NumberFormat("en-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

function thaiBahtText(num: number | string | null | undefined): string {
  if (num == null) return "ศูนย์บาทถ้วน";
  const n = typeof num === "string" ? parseFloat(num.replace(/,/g, "")) : num;
  if (isNaN(n) || n === 0) return "ศูนย์บาทถ้วน";

  const isNegative = n < 0;
  const abs = Math.abs(n);
  const fixed = abs.toFixed(2);
  const [bahtStr, satangStr] = fixed.split(".");

  const thaiDigits = ["ศูนย์", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"];
  const thaiUnits = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน"];

  function convertGroup(digits: string, isNotFirstGroup: boolean): string {
    let result = "";
    const len = digits.length;
    for (let i = 0; i < len; i++) {
      const d = parseInt(digits[i], 10);
      const pos = len - i - 1;
      if (d === 0) continue;

      if (pos === 0) {
        if (d === 1 && (len > 1 || isNotFirstGroup)) {
          result += digits.length === 1 && !isNotFirstGroup ? "หนึ่ง" : "เอ็ด";
        } else {
          result += thaiDigits[d];
        }
      } else if (pos === 1) {
        if (d === 1) result += "สิบ";
        else if (d === 2) result += "ยี่สิบ";
        else result += thaiDigits[d] + "สิบ";
      } else {
        result += thaiDigits[d] + thaiUnits[pos];
      }
    }
    return result;
  }

  let bahtText = "";
  let str = bahtStr;
  const groups: string[] = [];
  while (str.length > 0) {
    const start = Math.max(0, str.length - 6);
    groups.unshift(str.slice(start));
    str = str.slice(0, start);
  }

  for (let i = 0; i < groups.length; i++) {
    const gText = convertGroup(groups[i], i > 0);
    if (gText) {
      bahtText += gText;
      if (i < groups.length - 1) {
        bahtText += "ล้าน";
      }
    }
  }

  let satangText = "";
  if (satangStr && satangStr !== "00") {
    satangText = convertGroup(satangStr, false);
  }

  let res = "";
  if (bahtText) {
    res += bahtText + "บาท";
  }
  if (satangText) {
    res += satangText + "สตางค์";
  } else {
    res += "ถ้วน";
  }

  return (isNegative ? "ลบ" : "") + res;
}

function formatThaiTaxIdDisplay(raw?: string): string {
  const t = (raw ?? "").trim();
  if (!t) return "";
  const d = t.replace(/\D/g, "");
  if (d.length !== 13) return t;
  return `${d.slice(0, 1)}-${d.slice(1, 5)}-${d.slice(5, 10)}-${d.slice(10, 12)}-${d.slice(12, 13)}`;
}

const COMMON_UNIT_OPTIONS = [
  "slot",
  "month",
  "Pack",
  "hour",
  "sqm",
  "room",
  "contract",
  "day",
  "set",
  "job",
  "person",
  "item",
  "booking",
  "unit",
];

export interface TaxInvoiceInteractiveEditorProps {
  value: TaxInvoiceFullData;
  onChange: (data: TaxInvoiceFullData) => void;
  className?: string;
  sourceBadgeLabel?: string;
}

export function TaxInvoiceInteractiveEditor({
  value,
  onChange,
  className,
  sourceBadgeLabel,
}: TaxInvoiceInteractiveEditorProps) {
  const [accordionOpen, setAccordionOpen] = useState<string[]>([
    "seller",
    "customer",
    "document",
    "lines",
    "totals",
    "remarks",
    "signatures",
  ]);

  const editorContainerRef = useRef<HTMLDivElement>(null);

  const discountEnabledChoice: "yes" | "no" =
    value.discountEnabled === "no" ? "no" : "yes";

  // Recalculate totals dynamically
  const currentTotals = computeTaxInvoiceTotals({
    items: value.items,
    discountKind: value.discountKind,
    discount: value.discount,
    discountPercentage: value.discountPercentage,
    discountEnabled: discountEnabledChoice,
    vatEnabled: value.vatEnabled,
    vatPercent: value.vatPercent,
  });

  // Helper updates
  const updateSeller = (patch: Partial<TaxInvoiceFullData["seller"]>) => {
    onChange({
      ...value,
      seller: { ...value.seller, ...patch },
    });
  };

  const updateCustomer = (patch: Partial<TaxInvoiceFullData["customer"]>) => {
    onChange({
      ...value,
      customer: { ...value.customer, ...patch },
    });
  };

  const updateDocument = (patch: Partial<TaxInvoiceFullData["document"]>) => {
    const nextDocument = { ...value.document, ...patch };
    const nextSignatures =
      patch.documentDate !== undefined &&
      patch.documentDate !== value.document.documentDate
        ? {
            ...value.signatures,
            accountantDate: patch.documentDate,
            approvedByDate: patch.documentDate,
            ...(value.signatures.receivedByDate !== undefined
              ? { receivedByDate: patch.documentDate }
              : {}),
          }
        : value.signatures;
    onChange({
      ...value,
      document: nextDocument,
      signatures: nextSignatures,
    });
  };

  const updateLineItem = (index: number, patch: Partial<TaxInvoiceLineItem>) => {
    const nextItems = [...value.items];
    const target = nextItems[index];
    if (!target) return;
    const updated = { ...target, ...patch };
    updated.amount = lineAmount(updated.quantity, updated.unitPrice);
    nextItems[index] = updated;

    const totals = computeTaxInvoiceTotals({
      items: nextItems,
      discountKind: value.discountKind,
      discount: value.discount,
      discountPercentage: value.discountPercentage,
      discountEnabled: discountEnabledChoice,
      vatEnabled: value.vatEnabled,
      vatPercent: value.vatPercent,
    });

    onChange({
      ...value,
      items: nextItems,
      subtotal: totals.subtotal,
      beforeVat: totals.beforeVat,
      vatAmount: totals.vatAmount,
      grandTotal: totals.grandTotal,
    });
  };

  const addLineItem = () => {
    const nextNo = value.items.length + 1;
    const newItem: TaxInvoiceLineItem = {
      id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      no: nextNo,
      description: "",
      descriptionDetails: "",
      note: "",
      referenceInvoice: "",
      quantity: 1,
      unit: "slot",
      unitPrice: 0,
      amount: 0,
    };
    const nextItems = [...value.items, newItem];
    const totals = computeTaxInvoiceTotals({
      items: nextItems,
      discountKind: value.discountKind,
      discount: value.discount,
      discountPercentage: value.discountPercentage,
      discountEnabled: discountEnabledChoice,
      vatEnabled: value.vatEnabled,
      vatPercent: value.vatPercent,
    });

    onChange({
      ...value,
      items: nextItems,
      subtotal: totals.subtotal,
      beforeVat: totals.beforeVat,
      vatAmount: totals.vatAmount,
      grandTotal: totals.grandTotal,
    });
  };

  const removeLineItem = (index: number) => {
    if (value.items.length <= 1) return;
    const nextItems = value.items
      .filter((_, i) => i !== index)
      .map((item, i) => ({ ...item, no: i + 1 }));
    const totals = computeTaxInvoiceTotals({
      items: nextItems,
      discountKind: value.discountKind,
      discount: value.discount,
      discountPercentage: value.discountPercentage,
      discountEnabled: discountEnabledChoice,
      vatEnabled: value.vatEnabled,
      vatPercent: value.vatPercent,
    });

    onChange({
      ...value,
      items: nextItems,
      subtotal: totals.subtotal,
      beforeVat: totals.beforeVat,
      vatAmount: totals.vatAmount,
      grandTotal: totals.grandTotal,
    });
  };

  const updateDiscountEnabled = (discountEnabled: "yes" | "no") => {
    const totals = computeTaxInvoiceTotals({
      items: value.items,
      discountKind: value.discountKind,
      discount: value.discount,
      discountPercentage: value.discountPercentage,
      discountEnabled,
      vatEnabled: value.vatEnabled,
      vatPercent: value.vatPercent,
    });
    onChange({
      ...value,
      discountEnabled,
      subtotal: totals.subtotal,
      beforeVat: totals.beforeVat,
      vatAmount: totals.vatAmount,
      grandTotal: totals.grandTotal,
    });
  };

  const updateDiscountKind = (discountKind: DiscountKind) => {
    const totals = computeTaxInvoiceTotals({
      items: value.items,
      discountKind,
      discount: value.discount,
      discountPercentage: value.discountPercentage,
      discountEnabled: discountEnabledChoice,
      vatEnabled: value.vatEnabled,
      vatPercent: value.vatPercent,
    });
    onChange({
      ...value,
      discountKind,
      subtotal: totals.subtotal,
      beforeVat: totals.beforeVat,
      vatAmount: totals.vatAmount,
      grandTotal: totals.grandTotal,
    });
  };

  const updateDiscount = (discount: number) => {
    const totals = computeTaxInvoiceTotals({
      items: value.items,
      discountKind: value.discountKind,
      discount,
      discountPercentage: value.discountPercentage,
      discountEnabled: discountEnabledChoice,
      vatEnabled: value.vatEnabled,
      vatPercent: value.vatPercent,
    });
    onChange({
      ...value,
      discount,
      subtotal: totals.subtotal,
      beforeVat: totals.beforeVat,
      vatAmount: totals.vatAmount,
      grandTotal: totals.grandTotal,
    });
  };

  const updateDiscountPercentage = (discountPercentage: number) => {
    const totals = computeTaxInvoiceTotals({
      items: value.items,
      discountKind: value.discountKind,
      discount: value.discount,
      discountPercentage,
      discountEnabled: discountEnabledChoice,
      vatEnabled: value.vatEnabled,
      vatPercent: value.vatPercent,
    });
    onChange({
      ...value,
      discountPercentage,
      subtotal: totals.subtotal,
      beforeVat: totals.beforeVat,
      vatAmount: totals.vatAmount,
      grandTotal: totals.grandTotal,
    });
  };

  const updateVatEnabled = (vatEnabled: "yes" | "no") => {
    const totals = computeTaxInvoiceTotals({
      items: value.items,
      discountKind: value.discountKind,
      discount: value.discount,
      discountPercentage: value.discountPercentage,
      discountEnabled: discountEnabledChoice,
      vatEnabled,
      vatPercent: value.vatPercent,
    });
    onChange({
      ...value,
      vatEnabled,
      subtotal: totals.subtotal,
      beforeVat: totals.beforeVat,
      vatAmount: totals.vatAmount,
      grandTotal: totals.grandTotal,
    });
  };

  const updateVatPercent = (vatPercent: number) => {
    const totals = computeTaxInvoiceTotals({
      items: value.items,
      discountKind: value.discountKind,
      discount: value.discount,
      discountPercentage: value.discountPercentage,
      discountEnabled: discountEnabledChoice,
      vatEnabled: value.vatEnabled,
      vatPercent,
    });
    onChange({
      ...value,
      vatPercent,
      subtotal: totals.subtotal,
      beforeVat: totals.beforeVat,
      vatAmount: totals.vatAmount,
      grandTotal: totals.grandTotal,
    });
  };

  const updateRemarks = (patch: Partial<TaxInvoiceFullData["remarks"]>) => {
    onChange({
      ...value,
      remarks: { ...value.remarks, ...patch },
    });
  };

  const updateSignatures = (patch: Partial<TaxInvoiceFullData["signatures"]>) => {
    onChange({
      ...value,
      signatures: { ...value.signatures, ...patch },
    });
  };


  // Hotspot navigation: jump to section and open accordion
  const handleHotspotNavigate = useCallback((target: TaxInvoicePreviewNavTarget) => {
    let sectionKey = "";
    let elementId = "";

    switch (target.kind) {
      case "seller":
        sectionKey = "seller";
        elementId = "tax-inv-section-seller";
        break;
      case "customer":
        sectionKey = "customer";
        elementId = "tax-inv-section-customer";
        break;
      case "document":
        sectionKey = "document";
        elementId = "tax-inv-section-document";
        break;
      case "line":
        sectionKey = "lines";
        elementId = `tax-inv-line-${target.index}`;
        break;
      case "totals":
        sectionKey = "totals";
        elementId = "tax-inv-section-totals";
        break;
      case "remarks":
        sectionKey = "remarks";
        elementId = "tax-inv-section-remarks";
        break;
      case "signatures":
        sectionKey = "signatures";
        elementId = "tax-inv-section-signatures";
        break;
      case "template":
        sectionKey = "template";
        elementId = "tax-inv-section-template";
        break;
    }

    if (sectionKey) {
      setAccordionOpen((prev) =>
        prev.includes(sectionKey) ? prev : [...prev, sectionKey],
      );
      setTimeout(() => {
        const el = document.getElementById(elementId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }, 80);
    }
  }, []);

  const contactBits = [
    value.seller.phone?.trim() ? `Tel: ${value.seller.phone.trim()}` : null,
    value.seller.email?.trim() ? value.seller.email.trim() : null,
    value.seller.taxId ? `Tax ID: ${formatThaiTaxIdDisplay(value.seller.taxId)}` : null,
  ]
    .filter(Boolean)
    .join(" | ");

  const singleReferenceInvoice = useMemo(() => {
    for (let i = value.items.length - 1; i >= 0; i--) {
      const ref = value.items[i]?.referenceInvoice?.trim();
      if (ref && ref !== value.document.taxInvoiceNumber) {
        return ref;
      }
    }
    return "";
  }, [value.items, value.document.taxInvoiceNumber]);

  return (
    <div className={cn("space-y-4", className)} ref={editorContainerRef}>
      {/* Source Notice Banner */}
      <div className="rounded-xl border border-amber-300/80 bg-amber-50/90 dark:bg-amber-950/40 dark:border-amber-800/60 p-3.5 text-xs text-amber-950 dark:text-amber-200 shadow-2xs leading-relaxed">
        <span className="font-bold">Invoice source: </span>
        {sourceBadgeLabel || `Invoice #${value.document.taxInvoiceNumber || "—"}`}
        <span className="text-amber-900/90 dark:text-amber-300/90">
          {" "}
          — line items, seller, customer, discount, and VAT are fully editable with live interactive preview.
        </span>
      </div>

      {/* 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Form Accordion Sections */}
        <div className="xl:col-span-5 space-y-4">
          <Accordion
            type="multiple"
            value={accordionOpen}
            onValueChange={setAccordionOpen}
            className="w-full space-y-3"
          >
            {/* Section 1: Seller */}
            <AccordionItem
              value="seller"
              id="tax-inv-section-seller"
              className="scroll-mt-24 border border-border bg-card rounded-xl shadow-2xs overflow-hidden"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline data-[state=open]:bg-muted/40">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Building2 className="size-4 text-[#D49A42]" aria-hidden />
                  Company (seller)
                </span>
              </AccordionTrigger>
              <AccordionContent className="p-4 space-y-4 pt-2">
                <p className="text-xs text-muted-foreground">
                  Logo and stamp appear on the printed invoice. Legal name, tax ID, and address must match your Revenue Department registration.
                </p>

                {/* BRANDING SECTION */}
                <div className="space-y-3.5 pt-1 border-b border-border/60 pb-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    BRANDING
                  </div>

                  {/* Company logo card */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Company logo</Label>
                    <div className="relative rounded-xl border border-dashed border-border p-4 flex flex-col items-center justify-center bg-muted/20 min-h-[95px] transition-all hover:bg-muted/30">
                      {value.seller.logoUrl?.trim() ? (
                        <div className="relative group flex items-center justify-center">
                          <img
                            src={value.seller.logoUrl.trim()}
                            alt="Company logo"
                            className="max-h-16 max-w-[220px] object-contain"
                          />
                          <button
                            type="button"
                            onClick={() => updateSeller({ logoUrl: "" })}
                            className="absolute -top-2 -right-2 p-1 rounded-full bg-background border border-border shadow-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                            title="Remove logo"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1.5">
                          <ZenicHubLogo className="h-10 w-auto" />
                          <span className="text-[10px] text-muted-foreground">Default ZenicHub logo active</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Company stamp / seal card */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Company stamp / seal</Label>
                    <div className="relative rounded-xl border border-dashed border-border p-4 flex flex-col items-center justify-center bg-muted/10 min-h-[85px] transition-all hover:bg-muted/20">
                      {value.seller.stampImageUrl?.trim() ? (
                        <div className="relative group flex items-center justify-center">
                          <img
                            src={value.seller.stampImageUrl.trim()}
                            alt="Company stamp"
                            className="max-h-16 max-w-[160px] object-contain"
                          />
                          <button
                            type="button"
                            onClick={() => updateSeller({ stampImageUrl: "" })}
                            className="absolute -top-2 -right-2 p-1 rounded-full bg-background border border-border shadow-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                            title="Remove stamp"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-center">
                          <ImageIcon className="size-5 text-muted-foreground/60" />
                          <span className="text-xs text-muted-foreground">Drag and drop or click to choose</span>
                          <span className="text-[10px] text-muted-foreground/70">Images only</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Authorized signature (e-sign)</Label>
                    <div className="relative rounded-xl border border-dashed border-border p-4 flex flex-col items-center justify-center bg-muted/10 min-h-[85px] transition-all hover:bg-muted/20">
                      {value.seller.signatureImageUrl?.trim() ? (
                        <div className="relative group flex items-center justify-center">
                          <img
                            src={value.seller.signatureImageUrl.trim()}
                            alt="Authorized signature"
                            className="max-h-16 max-w-[160px] object-contain"
                          />
                          <button
                            type="button"
                            onClick={() => updateSeller({ signatureImageUrl: "" })}
                            className="absolute -top-2 -right-2 p-1 rounded-full bg-background border border-border shadow-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                            title="Remove e-sign"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-center">
                          <PenLine className="size-5 text-muted-foreground/60" />
                          <span className="text-xs text-muted-foreground">Uses the signer&apos;s profile e-sign</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* REGISTRATION SECTION */}
                <div className="space-y-3 pt-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    REGISTRATION
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">
                      Company name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      value={value.seller.companyName}
                      onChange={(e) => updateSeller({ companyName: e.target.value })}
                      placeholder="e.g. ZenicHub Co., Ltd. (Head Office)"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">
                      Company tax ID <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      value={value.seller.taxId}
                      onChange={(e) => updateSeller({ taxId: e.target.value })}
                      placeholder="0105567015789"
                      className="h-9 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Registered address</Label>
                    <Textarea
                      value={value.seller.address}
                      onChange={(e) => updateSeller({ address: e.target.value })}
                      rows={3}
                      className="text-xs resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Phone</Label>
                      <Input
                        value={value.seller.phone || ""}
                        onChange={(e) => updateSeller({ phone: e.target.value })}
                        placeholder="02-123-4567"
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Email</Label>
                      <Input
                        value={value.seller.email || ""}
                        onChange={(e) => updateSeller({ email: e.target.value })}
                        placeholder="billing@zenichub.com"
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Signatory Title</Label>
                    <Input
                      value={value.seller.signatoryTitle || ""}
                      onChange={(e) => updateSeller({ signatoryTitle: e.target.value })}
                      placeholder=""
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Signatory Name (Thai)</Label>
                      <Input
                        value={value.seller.signatoryName || ""}
                        onChange={(e) => updateSeller({ signatoryName: e.target.value })}
                        placeholder="ในนามของบริษัท ซีนิคฮับ จำกัด"
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Signatory Name (EN)</Label>
                      <Input
                        value={value.seller.signatoryNameEn || ""}
                        onChange={(e) => updateSeller({ signatoryNameEn: e.target.value })}
                        placeholder="In the name of Zenichub Co., Ltd"
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Section 2: Customer */}
            <AccordionItem
              value="customer"
              id="tax-inv-section-customer"
              className="scroll-mt-24 border border-border bg-card rounded-xl shadow-2xs overflow-hidden"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline data-[state=open]:bg-muted/40">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <UserRound className="size-4 text-[#D49A42]" aria-hidden />
                  Customer (buyer)
                </span>
              </AccordionTrigger>
              <AccordionContent className="p-4 space-y-4 pt-2">
                <p className="text-xs text-muted-foreground">
                  Buyer details for tax reporting and legal receipt generation.
                </p>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">
                      Customer / Legal Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      value={value.customer.name}
                      onChange={(e) => updateCustomer({ name: e.target.value })}
                      placeholder="Customer name"
                      className="h-9 text-xs font-medium"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Customer Tax ID</Label>
                      <Input
                        value={value.customer.taxId || ""}
                        onChange={(e) => updateCustomer({ taxId: e.target.value })}
                        placeholder="0105567000000"
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Phone</Label>
                      <Input
                        value={value.customer.phone || ""}
                        onChange={(e) => updateCustomer({ phone: e.target.value })}
                        placeholder="081-234-5678"
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Billing Address</Label>
                    <Textarea
                      value={value.customer.address || ""}
                      onChange={(e) => updateCustomer({ address: e.target.value })}
                      rows={3}
                      placeholder="เลขที่ / อาคาร / ถนน / แขวง / เขต / จังหวัด / รหัสไปรษณีย์"
                      className="text-xs resize-none"
                    />
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Section 3: Document */}
            <AccordionItem
              value="document"
              id="tax-inv-section-document"
              className="scroll-mt-24 border border-border bg-card rounded-xl shadow-2xs overflow-hidden"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline data-[state=open]:bg-muted/40">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <FileText className="size-4 text-[#D49A42]" aria-hidden />
                  Document
                </span>
              </AccordionTrigger>
              <AccordionContent className="p-4 space-y-4 pt-2">
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Document Title (Thai)</Label>
                      <Input
                        value={value.document.documentTitleTh}
                        onChange={(e) => updateDocument({ documentTitleTh: e.target.value })}
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Document Title (EN)</Label>
                      <Input
                        value={value.document.documentTitleEn}
                        onChange={(e) => updateDocument({ documentTitleEn: e.target.value })}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Document Date</Label>
                      <Input
                        value={value.document.documentDate}
                        onChange={(e) => updateDocument({ documentDate: e.target.value })}
                        placeholder="DD/MM/YYYY"
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">
                        {(value.document.documentTitleEn || "").toUpperCase().includes("RECEIPT")
                          ? "Tax Invoice Number"
                          : "Invoice Number"}
                      </Label>
                      <Input
                        value={value.document.taxInvoiceNumber}
                        onChange={(e) => updateDocument({ taxInvoiceNumber: e.target.value })}
                        placeholder="INV-BK-202604-001"
                        className="h-9 text-xs font-mono font-medium"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Payment Due Date</Label>
                      <Input
                        value={value.document.dueDate || ""}
                        onChange={(e) => updateDocument({ dueDate: e.target.value })}
                        placeholder="DD/MM/YYYY"
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Footer Label</Label>
                      <Input
                        value={value.document.documentLabel || ""}
                        onChange={(e) => updateDocument({ documentLabel: e.target.value })}
                        placeholder="Original tax invoice / Receipt"
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Section 4: Line Items */}
            <AccordionItem
              value="lines"
              id="tax-inv-section-lines"
              className="scroll-mt-24 border border-border bg-card rounded-xl shadow-2xs overflow-hidden"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline data-[state=open]:bg-muted/40">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <ListOrdered className="size-4 text-[#D49A42]" aria-hidden />
                  Line items ({value.items.length})
                </span>
              </AccordionTrigger>
              <AccordionContent className="p-4 space-y-4 pt-2">
                <p className="text-xs text-muted-foreground">
                  Quantity × Unit price in THB. Add custom lines for cleaning, equipment, or deposits.
                </p>

                <div className="space-y-3">
                  {value.items.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      id={`tax-inv-line-${idx}`}
                      className="scroll-mt-28 rounded-xl border border-border bg-muted/20 p-3.5 space-y-3 shadow-2xs transition-all hover:border-[#D49A42]/50"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                        <span className="text-xs font-bold text-foreground">
                          Line {idx + 1}
                        </span>
                        {value.items.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10"
                            onClick={() => removeLineItem(idx)}
                          >
                            <Trash2 className="size-3 mr-1" />
                            Remove
                          </Button>
                        )}
                      </div>

                      <div className="space-y-2.5">
                        <div className="space-y-1">
                          <Label className="text-[11px] font-semibold">Description (Details)</Label>
                          <Input
                            value={item.description}
                            onChange={(e) => updateLineItem(idx, { description: e.target.value })}
                            placeholder="e.g. Facility Room Booking / Rental Payment"
                            className="h-8 text-xs font-medium"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold">Sub-detail</Label>
                            <Input
                              value={item.descriptionDetails || ""}
                              onChange={(e) =>
                                updateLineItem(idx, { descriptionDetails: e.target.value })
                              }
                              placeholder="e.g. Additional details, scope, or schedule"
                              className="h-8 text-xs"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold">Reference Ref / Note</Label>
                            <Input
                              value={item.referenceInvoice || item.note || ""}
                              onChange={(e) =>
                                updateLineItem(idx, { referenceInvoice: e.target.value })
                              }
                              placeholder="e.g. BK-202609-01"
                              className="h-8 text-xs"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-12 gap-2 pt-1 border-t border-border/50">
                          <div className="col-span-3 space-y-1">
                            <Label className="text-[11px] font-semibold">Qty</Label>
                            <Input
                              type="number"
                              min={0.01}
                              step={1}
                              value={item.quantity}
                              onChange={(e) =>
                                updateLineItem(idx, {
                                  quantity: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="h-8 text-xs font-mono"
                            />
                          </div>
                          <div className="col-span-4 space-y-1">
                            <Label className="text-[11px] font-semibold">Unit</Label>
                            <select
                              value={item.unit}
                              onChange={(e) => updateLineItem(idx, { unit: e.target.value })}
                              className="w-full h-8 px-2 text-xs rounded-md border border-input bg-background font-normal focus:outline-none focus:ring-1 focus:ring-ring"
                            >
                              {COMMON_UNIT_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                              {!COMMON_UNIT_OPTIONS.includes(item.unit) && (
                                <option value={item.unit}>{item.unit}</option>
                              )}
                            </select>
                          </div>
                          <div className="col-span-5 space-y-1">
                            <Label className="text-[11px] font-semibold">Unit Price (THB)</Label>
                            <Input
                              type="number"
                              min={0}
                              value={item.unitPrice}
                              onChange={(e) =>
                                updateLineItem(idx, {
                                  unitPrice: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="h-8 text-xs font-mono"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs pt-1">
                          <span className="text-muted-foreground font-medium">Line Amount:</span>
                          <span className="font-mono font-bold text-foreground">
                            THB {formatThb(item.amount)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full h-9 text-xs font-semibold gap-1.5 border-dashed"
                    onClick={addLineItem}
                  >
                    <Plus className="size-3.5" />
                    Add line item
                  </Button>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Section 5: Totals & VAT */}
            <AccordionItem
              value="totals"
              id="tax-inv-section-totals"
              className="scroll-mt-24 border border-border bg-card rounded-xl shadow-2xs overflow-hidden"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline data-[state=open]:bg-muted/40">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Calculator className="size-4 text-[#D49A42]" aria-hidden />
                  Totals &amp; VAT
                </span>
              </AccordionTrigger>
              <AccordionContent className="p-4 space-y-4 pt-2">
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Apply Discount</Label>
                      <select
                        value={discountEnabledChoice}
                        onChange={(e) =>
                          updateDiscountEnabled(e.target.value as "yes" | "no")
                        }
                        className="w-full h-9 px-2.5 text-xs rounded-md border border-input bg-background font-normal focus:outline-none focus:ring-1 focus:ring-ring"
                      >
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    </div>
                    {discountEnabledChoice === "yes" ? (
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Discount Type</Label>
                        <select
                          value={value.discountKind}
                          onChange={(e) =>
                            updateDiscountKind(e.target.value as DiscountKind)
                          }
                          className="w-full h-9 px-2.5 text-xs rounded-md border border-input bg-background font-normal focus:outline-none focus:ring-1 focus:ring-ring"
                        >
                          <option value="fixed">Fixed amount (THB)</option>
                          <option value="percent">Percentage (%)</option>
                        </select>
                      </div>
                    ) : (
                      <div />
                    )}
                  </div>

                  {discountEnabledChoice === "yes" ? (
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">
                        {value.discountKind === "percent"
                          ? "Discount (%)"
                          : "Discount (THB)"}
                      </Label>
                      {value.discountKind === "percent" ? (
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={value.discountPercentage}
                          onChange={(e) =>
                            updateDiscountPercentage(
                              Math.max(0, Number(e.target.value) || 0),
                            )
                          }
                          className="h-9 text-xs font-mono"
                        />
                      ) : (
                        <Input
                          type="number"
                          min={0}
                          value={value.discount}
                          onChange={(e) =>
                            updateDiscount(Math.max(0, Number(e.target.value) || 0))
                          }
                          className="h-9 text-xs font-mono"
                        />
                      )}
                    </div>
                  ) : null}

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Apply VAT</Label>
                      <select
                        value={value.vatEnabled}
                        onChange={(e) => updateVatEnabled(e.target.value as "yes" | "no")}
                        className="w-full h-9 px-2.5 text-xs rounded-md border border-input bg-background font-normal focus:outline-none focus:ring-1 focus:ring-ring"
                      >
                        <option value="yes">Yes (Include VAT)</option>
                        <option value="no">No (0% VAT)</option>
                      </select>
                    </div>

                    {value.vatEnabled === "yes" && (
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">VAT %</Label>
                        <select
                          value={value.vatPercent}
                          onChange={(e) => updateVatPercent(Number(e.target.value) || 7)}
                          className="w-full h-9 px-2.5 text-xs rounded-md border border-input bg-background font-normal focus:outline-none focus:ring-1 focus:ring-ring"
                        >
                          <option value={7}>7% (Thailand Standard)</option>
                          <option value={0}>0%</option>
                          <option value={10}>10%</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Calculated Totals Summary Box */}
                  <div className="rounded-xl border border-border/80 bg-muted/30 p-3.5 space-y-2 text-xs">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal</span>
                      <span className="font-mono font-medium text-foreground">
                        {formatThb(currentTotals.subtotal)}
                      </span>
                    </div>
                    {discountEnabledChoice === "yes" ? (
                      <div className="flex justify-between text-muted-foreground">
                        <span>
                          Discount
                          {value.discountKind === "percent"
                            ? ` (${value.discountPercentage}%)`
                            : ""}
                        </span>
                        <span className="font-mono font-medium text-rose-600">
                          − {formatThb(currentTotals.discountAppliedThb)}
                        </span>
                      </div>
                    ) : null}
                    <div className="flex justify-between text-muted-foreground">
                      <span>Before VAT</span>
                      <span className="font-mono font-medium text-foreground">
                        {formatThb(currentTotals.beforeVat)}
                      </span>
                    </div>
                    {value.vatEnabled === "yes" && (
                      <div className="flex justify-between text-muted-foreground">
                        <span>VAT ({value.vatPercent}%)</span>
                        <span className="font-mono font-medium text-foreground">
                          {formatThb(currentTotals.vatAmount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-border font-bold text-sm text-foreground">
                      <span>Grand Total (THB)</span>
                      <span className="font-mono text-[#D49A42]">
                        {formatThb(currentTotals.grandTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Section 6: Remarks & Payment */}
            <AccordionItem
              value="remarks"
              id="tax-inv-section-remarks"
              className="scroll-mt-24 border border-border bg-card rounded-xl shadow-2xs overflow-hidden"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline data-[state=open]:bg-muted/40">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <PenLine className="size-4 text-[#D49A42]" aria-hidden />
                  Notes &amp; Payment
                </span>
              </AccordionTrigger>
              <AccordionContent className="p-4 space-y-4 pt-2">
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Withholding Tax Note (Thai)</Label>
                    <Input
                      value={value.remarks.withholdingTaxNoteTh || ""}
                      onChange={(e) => updateRemarks({ withholdingTaxNoteTh: e.target.value })}
                      placeholder="e.g. หมายเหตุ : บริษัทได้รับการยกเว้นหักภาษี ณ ที่จ่าย 3% ตามเลขที่บัตรส่งเสริม 68-0755-2-00-5-0"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Withholding Tax Note (EN)</Label>
                    <Input
                      value={value.remarks.withholdingTaxNoteEn || ""}
                      onChange={(e) => updateRemarks({ withholdingTaxNoteEn: e.target.value })}
                      placeholder="e.g. Remark : Please do not withhold Tax 3% - Tax exemption by BOI No. 68-0755-2-00-5-0"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Payment Instruction (Thai)</Label>
                    <Input
                      value={value.remarks.paymentInstructionTh || ""}
                      onChange={(e) => updateRemarks({ paymentInstructionTh: e.target.value })}
                      placeholder="e.g. กรุณาโอนเงินเข้าบัญชีในนาม บจก. ซีนิฮับ"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Bank Account Details</Label>
                    <Textarea
                      value={value.remarks.bankAccountDetails || ""}
                      onChange={(e) => updateRemarks({ bankAccountDetails: e.target.value })}
                      rows={3}
                      placeholder="e.g. บัญชีออมทรัพย์ ธ.กสิกรไทย สาขาถนนรัชดาภิเษก(สุขุมวิท-พระราม4) เลขที่บัญชี 212-8-05026-7"
                      className="text-xs resize-none"
                    />
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Section 7: Signature Dates */}
            <AccordionItem
              value="signatures"
              id="tax-inv-section-signatures"
              className="scroll-mt-24 border border-border bg-card rounded-xl shadow-2xs overflow-hidden"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline data-[state=open]:bg-muted/40">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <PenLine className="size-4 text-[#D49A42]" aria-hidden />
                  Signature dates
                </span>
              </AccordionTrigger>
              <AccordionContent className="p-4 space-y-4 pt-2">
                {(() => {
                  const isReceipt =
                    (value.document.documentTitleEn || "").toUpperCase().includes("TAX INVOICE") ||
                    ((value.document.documentTitleEn || "").toUpperCase().includes("RECEIPT") &&
                      !(value.document.documentTitleEn || "").toUpperCase().includes("ORIGINAL INVOICE"));
                  return (
                    <div className={cn("grid gap-3", isReceipt ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3")}>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Customer Date</Label>
                        <Input
                          value={value.signatures.customerDate || ""}
                          onChange={(e) => updateSignatures({ customerDate: e.target.value })}
                          placeholder="DD/MM/YYYY"
                          className="h-9 text-xs font-mono"
                        />
                      </div>
                      {isReceipt ? (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">Received by Date</Label>
                          <Input
                            value={value.signatures.receivedByDate || ""}
                            onChange={(e) => updateSignatures({ receivedByDate: e.target.value })}
                            placeholder="DD/MM/YYYY"
                            className="h-9 text-xs font-mono"
                          />
                        </div>
                      ) : null}
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Accountant Date</Label>
                        <Input
                          value={value.signatures.accountantDate || ""}
                          onChange={(e) => updateSignatures({ accountantDate: e.target.value })}
                          placeholder="DD/MM/YYYY"
                          className="h-9 text-xs font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Approved Date</Label>
                        <Input
                          value={value.signatures.approvedByDate || ""}
                          onChange={(e) => updateSignatures({ approvedByDate: e.target.value })}
                          placeholder="DD/MM/YYYY"
                          className="h-9 text-xs font-mono"
                        />
                      </div>
                    </div>
                  );
                })()}
              </AccordionContent>
            </AccordionItem>


          </Accordion>
        </div>

        {/* Right Column: Live Paper Preview with Hotspot Click Navigation */}
        <div className="xl:col-span-7 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-1 h-3.5 bg-[#D49A42] rounded-full" />
              <span className="text-[11px] font-bold tracking-wider text-foreground uppercase">
                LIVE PREVIEW
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground">
              Click any section to edit
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Thai B2B/B2C template with live paper layout. Click anywhere on the preview to jump to matching fields.
          </p>

          {/* Paper Document Container */}
          <div className="rounded-xl border border-border/80 bg-stone-100/80 dark:bg-stone-900/40 p-3 sm:p-4 shadow-inner overflow-x-auto">
            <div id="tax-invoice-paper-preview" className="invoice-paper-sheet bg-white text-[11px] text-black shadow-md rounded-sm p-5 sm:p-6 border border-neutral-300 max-w-[680px] mx-auto min-w-[500px]">
              {/* Header Section (Seller Hotspot) */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => handleHotspotNavigate({ kind: "seller" })}
                className="invoice-seller-header cursor-pointer text-center pb-3 border-b border-black text-gray-800 transition-colors hover:bg-amber-100/70 p-1.5 rounded-sm"
              >
                <div className="mb-2 flex justify-center">
                  {value.seller.logoUrl?.trim() ? (
                    <img
                      src={value.seller.logoUrl.trim()}
                      alt={value.seller.companyName || "Logo"}
                      className="max-h-14 sm:max-h-16 max-w-[220px] object-contain"
                    />
                  ) : (
                    <ZenicHubLogo className="max-h-14 sm:max-h-16 max-w-[220px] object-contain" />
                  )}
                </div>
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-gray-950">
                  {value.seller.companyName}
                </h1>
                <p className="text-xs sm:text-[13px] font-medium leading-normal mt-0.5">
                  {value.seller.address}
                </p>
                {contactBits ? (
                  <p className="text-xs sm:text-[13px] text-gray-700 leading-normal mt-0.5">{contactBits}</p>
                ) : null}
              </div>

              {/* Customer & Document Metadata Row */}
              <div className="invoice-meta-header flex justify-between py-3 gap-3 text-[11px] leading-snug">
                {/* Customer Hotspot */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => handleHotspotNavigate({ kind: "customer" })}
                  className="cursor-pointer space-y-0.5 max-w-[58%] text-left transition-colors hover:bg-amber-100/70 p-1.5 rounded-sm"
                >
                  <p>
                    <span className="font-bold">CUSTOMER NAME:</span>{" "}
                    <span className="font-semibold text-gray-900">{value.customer.name}</span>
                  </p>
                  <p>
                    <span className="font-bold">TAX ID:</span>{" "}
                    <span>{formatThaiTaxIdDisplay(value.customer.taxId) || "—"}</span>
                  </p>
                  <p>
                    <span className="font-bold">PHONE:</span>{" "}
                    <span>{value.customer.phone || "—"}</span>
                  </p>
                  <p>
                    <span className="font-bold">ADDRESS:</span>{" "}
                    <span>{value.customer.address || "—"}</span>
                  </p>
                </div>

                {/* Document Metadata Hotspot */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => handleHotspotNavigate({ kind: "document" })}
                  className="cursor-pointer text-right space-y-0.5 min-w-[180px] transition-colors hover:bg-amber-100/70 p-1.5 rounded-sm"
                >
                  {value.document.documentTitleTh?.trim() ? (
                    <p className="font-bold text-xs sm:text-sm text-gray-950 leading-tight">
                      {value.document.documentTitleTh.trim()}
                    </p>
                  ) : null}
                  <p className="font-bold uppercase tracking-wider text-xs text-gray-950 leading-tight">
                    {value.document.documentTitleEn || "ORIGINAL INVOICE"}
                  </p>
                  <p>
                    <span className="font-bold">DATE:</span>{" "}
                    <span>{value.document.documentDate}</span>
                  </p>
                  <p>
                    <span className="font-bold">
                      {((value.document.documentTitleEn || "").toUpperCase().includes("TAX INVOICE") ||
                       ((value.document.documentTitleEn || "").toUpperCase().includes("RECEIPT") &&
                        !(value.document.documentTitleEn || "").toUpperCase().includes("ORIGINAL INVOICE")))
                        ? "TAX INVOICE NO:"
                        : "INVOICE NO:"}
                    </span>{" "}
                    <span className="font-mono font-semibold">{value.document.taxInvoiceNumber}</span>
                  </p>
                  {value.document.dueDate ? (
                    <p>
                      <span className="font-bold">DUE DATE:</span>{" "}
                      <span>{value.document.dueDate}</span>
                    </p>
                  ) : null}
                  {value.document.documentLabel?.trim() ? (
                    <p className="text-[10px] text-gray-600">
                      {value.document.documentLabel.trim()}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Table Section */}
              <div className="invoice-table-section">
                {/* Line Items Table */}
                <table className="invoice-items-table w-full border-collapse border border-black text-[11px]">
                <thead>
                  <tr className="bg-[#D49A42] text-black font-bold text-center border-b border-black">
                    <th className="border-r border-black p-1 sm:p-1.5 w-12 text-center leading-tight">
                      <div>ลำดับ</div>
                      <div className="font-semibold text-[10px]">No.</div>
                    </th>
                    <th className="border-r border-black p-1 sm:p-1.5 text-center leading-tight">
                      <div>รายการ</div>
                      <div className="font-semibold text-[10px]">Details</div>
                    </th>
                    <th className="border-r border-black p-1 sm:p-1.5 w-20 text-center leading-tight">
                      <div>จำนวน</div>
                      <div className="font-semibold text-[10px]">Quantity</div>
                    </th>
                    <th className="border-r border-black p-1 sm:p-1.5 w-18 text-center leading-tight">
                      <div>หน่วย</div>
                      <div className="font-semibold text-[10px]">Unit</div>
                    </th>
                    <th className="border-r border-black p-1 sm:p-1.5 w-24 text-center leading-tight">
                      <div>ราคาต่อหน่วย</div>
                      <div className="font-semibold text-[10px]">Unit Price</div>
                    </th>
                    <th className="p-1 sm:p-1.5 w-24 text-center leading-tight">
                      <div>จำนวนเงิน</div>
                      <div className="font-semibold text-[10px]">Amount</div>
                    </th>
                  </tr>
                </thead>
                <tbody className="invoice-items-tbody">
                  {value.items.map((item, idx) => (
                    <tr
                      key={item.id || idx}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleHotspotNavigate({ kind: "line", index: idx })}
                      className="cursor-pointer align-top transition-colors hover:bg-amber-100/70"
                    >
                      <td className="border-r border-black p-2 text-center">{item.no}</td>
                      <td className="border-r border-black p-2 align-top h-full">
                        <div
                          className={cn(
                            "flex flex-col justify-between h-full",
                            value.items.length <= 2
                              ? "min-h-[140px]"
                              : idx === value.items.length - 1
                                ? "min-h-[80px]"
                                : "min-h-full",
                          )}
                        >
                          <div>
                            <p className="font-bold text-gray-900">{item.description}</p>
                            {item.descriptionDetails ? (
                              <p className="text-[10px] text-gray-700 mt-0.5 whitespace-pre-wrap">
                                {item.descriptionDetails}
                              </p>
                            ) : null}
                          </div>
                          {idx === value.items.length - 1 &&
                          singleReferenceInvoice &&
                          singleReferenceInvoice !== value.document.taxInvoiceNumber &&
                          !((value.document.documentTitleEn || "").toUpperCase().includes("ORIGINAL INVOICE")) &&
                          !((value.document.documentTitleEn || "").toUpperCase().includes("INVOICE") &&
                            !((value.document.documentTitleEn || "").toUpperCase().includes("RECEIPT"))) ? (
                            <p className="text-[9px] text-gray-500 mt-auto pt-4 mb-2 sm:mb-2.5 font-medium">
                              Reference Invoice: {singleReferenceInvoice}
                            </p>
                          ) : null}
                        </div>
                      </td>
                      <td className="border-r border-black p-2 text-center font-mono">
                        {formatThb(item.quantity)}
                      </td>
                      <td className="border-r border-black p-2 text-center">{item.unit}</td>
                      <td className="border-r border-black p-2 text-right font-mono">
                        {formatThb(item.unitPrice)}
                      </td>
                      <td className="p-2 text-right font-mono font-medium">
                        {formatThb(item.amount)}
                      </td>
                    </tr>
                  ))}

                  {/* Print Visual Spacing Row */}
                  <tr className="h-8 border-b border-black">
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td></td>
                  </tr>
                </tbody>

                {/* Totals Tbody inside the same table for exact column alignment */}
                <tbody
                  role="button"
                  tabIndex={0}
                  onClick={() => handleHotspotNavigate({ kind: "totals" })}
                  className="invoice-totals-tbody cursor-pointer text-[11px] transition-colors hover:bg-amber-100/70"
                >
                  {/* Row 1: Thai Baht text in orange cell on left, Sub Total on right */}
                  <tr>
                    <td
                      colSpan={2}
                      className="border-r border-b border-black bg-orange-300 p-1.5 text-center align-middle font-bold text-[10px] sm:text-xs text-black"
                    >
                      {thaiBahtText(currentTotals.grandTotal)}
                    </td>
                    <td colSpan={3} className="p-1.5 text-right font-medium border-0 border-transparent">
                      รวมเป็นเงิน / Sub Total(THB)
                    </td>
                    <td className="p-1.5 text-right font-mono w-24 bg-[#D49A42]/30 border-l border-b border-black">
                      {formatThb(currentTotals.subtotal)}
                    </td>
                  </tr>

                  {/* Discount */}
                  {discountEnabledChoice === "yes" ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="border-l border-black border-t-0 border-r-0 border-b-0 p-1.5 text-right font-medium"
                      >
                        ส่วนลด / Discount
                        {value.discountKind === "percent"
                          ? ` (${value.discountPercentage}%)`
                          : ""}
                      </td>
                      <td className="p-1.5 text-right font-mono w-24 bg-white border-l border-b border-black">
                        {formatThb(currentTotals.discountAppliedThb)}
                      </td>
                    </tr>
                  ) : null}

                  {/* Before VAT */}
                  <tr>
                    <td colSpan={5} className="border-l border-black border-t-0 border-r-0 border-b-0 p-1.5 text-right font-medium">
                      ก่อนภาษีมูลค่าเพิ่ม / Before VAT (THB)
                    </td>
                    <td className="p-1.5 text-right font-mono w-24 bg-white border-l border-b border-black">
                      {formatThb(currentTotals.beforeVat)}
                    </td>
                  </tr>

                  {/* VAT 7% */}
                  {value.vatEnabled === "yes" && (
                    <tr>
                      <td colSpan={5} className="border-l border-black border-t-0 border-r-0 border-b-0 p-1.5 text-right font-medium">
                        จำนวนภาษีมูลค่าเพิ่ม / Vat {value.vatPercent}%
                      </td>
                      <td className="p-1.5 text-right font-mono w-24 bg-white border-l border-b border-black">
                        {formatThb(currentTotals.vatAmount)}
                      </td>
                    </tr>
                  )}

                  {/* Grand Total */}
                  <tr className="font-bold">
                    <td colSpan={5} className="border-l border-b border-black border-t-0 border-r-0 p-1.5 text-right font-bold">
                      จำนวนเงินรวมทั้งสิ้น / Grand Total (THB)
                    </td>
                    <td className="p-1.5 text-right font-mono w-24 bg-[#D49A42] border-l border-b border-black text-black">
                      {formatThb(currentTotals.grandTotal)}
                    </td>
                  </tr>
                </tbody>
              </table>

                {/* Footer Remarks & Signature — 2 balanced columns matching Photo 4 & /billing/tax-invoice/new */}
                <div className="invoice-footer-section flex flex-col border-x border-b border-black">
                  <table className="invoice-footer-table w-full text-[10px] sm:text-[11px] border-collapse border-0 leading-tight">
                    <tbody>
                      <tr>
                        {/* Left Column: Remarks & References */}
                        <td className="w-[58%] sm:w-[62%] align-top p-2 sm:p-2.5 text-left text-[9px] sm:text-[9.5px] leading-snug">
                          <div
                            role="button"
                            tabIndex={0}
                            translate="no"
                            onClick={() => handleHotspotNavigate({ kind: "remarks" })}
                            className="notranslate cursor-pointer space-y-0.5 transition-colors hover:bg-amber-100/70 p-1 rounded-sm text-black"
                          >
                            {(value.remarks.withholdingTaxNoteTh || value.remarks.withholdingTaxNoteEn) && (
                              <div className="font-semibold text-black space-y-0.5">
                                {value.remarks.withholdingTaxNoteTh?.trim() ? (
                                  <div>{value.remarks.withholdingTaxNoteTh.trim()}</div>
                                ) : null}
                                {value.remarks.withholdingTaxNoteEn?.trim() ? (
                                  <div>{value.remarks.withholdingTaxNoteEn.trim()}</div>
                                ) : null}
                              </div>
                            )}
                            {value.remarks.paymentInstructionTh?.trim() && (
                              <p className="text-black font-medium">{value.remarks.paymentInstructionTh.trim()}</p>
                            )}
                            {value.remarks.bankAccountDetails?.trim() && (
                              <p className="text-black font-medium">{value.remarks.bankAccountDetails.trim()}</p>
                            )}
                            {value.templateRevision && (
                              <p
                                role="button"
                                tabIndex={0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleHotspotNavigate({ kind: "template" });
                                }}
                                className="text-gray-500 pt-1 hover:underline"
                              >
                                Template {value.templateRevision}
                              </p>
                            )}
                          </div>
                        </td>

                        {/* Right Column: Stamp & Signatory Names (without "Authorized signature" line) */}
                        <td className="w-[42%] sm:w-[38%] align-top p-2 sm:p-2.5 text-right">
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => handleHotspotNavigate({ kind: "seller" })}
                            className="cursor-pointer transition-colors hover:bg-amber-100/70 p-1 rounded-sm flex flex-col items-end"
                          >
                            <div className="h-[60px] sm:h-[70px] w-full min-w-[120px] flex items-center justify-end">
                              {value.seller.stampImageUrl?.trim() ? (
                                <img
                                  src={value.seller.stampImageUrl.trim()}
                                  alt="Stamp"
                                  className="max-h-[60px] sm:max-h-[70px] max-w-[140px] object-contain"
                                />
                              ) : null}
                            </div>
                            {value.seller.signatureImageUrl?.trim() ? (
                              <img
                                src={value.seller.signatureImageUrl.trim()}
                                alt="Authorized signature"
                                className="mt-1 max-h-12 max-w-[160px] object-contain"
                              />
                            ) : null}
                            {value.seller.signatoryName && (
                              <p className="text-[10px] text-black mt-0.5 ml-auto whitespace-pre-line">{value.seller.signatoryName}</p>
                            )}
                            {value.seller.signatoryNameEn && (
                              <p className="text-[10px] text-black mt-0.5 ml-auto whitespace-pre-line">{value.seller.signatoryNameEn}</p>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Spacer above signatures row */}
                      <tr className="pointer-events-none select-none invoice-signature-spacer">
                        <td colSpan={2} className="h-0 p-0 border-0">
                          <div className="min-h-[14px] sm:min-h-[18px]" />
                        </td>
                      </tr>

                      {/* Signatures Dates Row */}
                      {(() => {
                        const isReceiptDoc =
                          (value.document.documentTitleEn || "").toUpperCase().includes("TAX INVOICE") ||
                          ((value.document.documentTitleEn || "").toUpperCase().includes("RECEIPT") &&
                            !(value.document.documentTitleEn || "").toUpperCase().includes("ORIGINAL INVOICE"));
                        return (
                          <tr
                            role="button"
                            tabIndex={0}
                            onClick={() => handleHotspotNavigate({ kind: "signatures" })}
                            className="cursor-pointer transition-colors hover:bg-amber-100/70"
                          >
                            <td colSpan={2} className="border-t border-dashed border-gray-300 px-2 py-2 text-left align-top">
                              <div
                                className={cn(
                                  "grid gap-1 text-[10px] text-center text-gray-600",
                                  isReceiptDoc ? "grid-cols-4" : "grid-cols-3"
                                )}
                              >
                                <div className="flex flex-col items-center">
                                  <span className="block font-medium">Customer</span>
                                  <span className="min-h-[14px]">{value.signatures.customerDate || ""}</span>
                                  <span className="text-gray-400 font-mono text-[9px] tracking-wider select-none leading-none mt-0.5">
                                    วันที่ ....................
                                  </span>
                                </div>
                                {isReceiptDoc && (
                                  <div className="flex flex-col items-center">
                                    <span className="block font-medium">Received by</span>
                                    <span className="min-h-[14px]">{value.signatures.receivedByDate || ""}</span>
                                    <span className="text-gray-400 font-mono text-[9px] tracking-wider select-none leading-none mt-0.5">
                                      วันที่ ....................
                                    </span>
                                  </div>
                                )}
                                <div className="flex flex-col items-center">
                                  <span className="flex h-10 w-full items-center justify-center">
                                    {value.signatures.accountantSignatureImageUrl?.trim() ? (
                                      <img
                                        src={value.signatures.accountantSignatureImageUrl.trim()}
                                        alt=""
                                        className="max-h-10 max-w-[88px] object-contain"
                                      />
                                    ) : null}
                                  </span>
                                  <span className="block font-medium">Accountant</span>
                                  <span className="min-h-[14px]">{value.signatures.accountantDate || ""}</span>
                                  <span className="text-gray-400 font-mono text-[9px] tracking-wider select-none leading-none mt-0.5">
                                    วันที่ ....................
                                  </span>
                                </div>
                                <div className="flex flex-col items-center">
                                  <span className="flex h-10 w-full items-center justify-center">
                                    {value.signatures.approvedBySignatureImageUrl?.trim() ? (
                                      <img
                                        src={value.signatures.approvedBySignatureImageUrl.trim()}
                                        alt=""
                                        className="max-h-10 max-w-[88px] object-contain"
                                      />
                                    ) : null}
                                  </span>
                                  <span className="block font-medium">Approved by</span>
                                  <span className="min-h-[14px]">{value.signatures.approvedByDate || ""}</span>
                                  <span className="text-gray-400 font-mono text-[9px] tracking-wider select-none leading-none mt-0.5">
                                    วันที่ ....................
                                  </span>
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })()}
                    </tbody>
                  </table>
                </div>
              <div className="invoice-bottom-center-label text-center pt-2 pb-0.5 text-[9px] font-semibold text-gray-500 tracking-wider select-none">
                {((value.document.documentTitleEn || "").toUpperCase().includes("TAX INVOICE") ||
                 ((value.document.documentTitleEn || "").toUpperCase().includes("RECEIPT") &&
                  !(value.document.documentTitleEn || "").toUpperCase().includes("ORIGINAL INVOICE")))
                  ? "Tax Invoice / Receipt"
                  : "Invoice"}
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
