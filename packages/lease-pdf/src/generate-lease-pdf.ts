/**
 * Lease Agreement PDF Generator (TypeScript / Browser)
 *
 * Builds a styled HTML document from lease form JSON data,
 * then opens a print-ready window for "Save as PDF" or
 * returns the HTML string for server-side PDF generation.
 *
 * Usage:
 *   import { printLeasePdf, buildLeaseHtml } from "@repo/lease-pdf";
 *
 *   // Option 1: Open print preview in browser (user saves as PDF)
 *   printLeasePdf(leaseData);
 *
 *   // Option 2: Get raw HTML (send to backend for PDF conversion)
 *   const html = buildLeaseHtml(leaseData);
 */

import {
  buildLeasePaymentDetailsHtml,
  formatPaymentMethodsLine,
} from "./lease-payment-html";

// ── Types ──────────────────────────────────────────────────────────

export interface LeaseParty {
  type?: "INDIVIDUAL" | "COMPANY";
  name?: string;
  idNumber?: string;
  address?: string;
  phone?: string;
  email?: string;
}

export interface LeasePremises {
  unitId?: number | string;
  furnishingStatus?: "FULL" | "PARTIAL" | "NONE";
  includedItems?: string;
  usePurpose?: "RESIDENTIAL" | "COMMERCIAL";
  commercialUseDetails?: string;
  possessionDate?: string;
}

export interface LeaseRent {
  amount?: number;
  currency?: string;
  paymentDueDay?: number;
  paymentMethods?: string[];
  bankDetails?: string;
}

export interface LeaseDeposit {
  months?: number;
  amount?: number;
}

export interface LeaseLatePayment {
  gracePeriodDays?: number;
  feeType?: "FIXED" | "PERCENTAGE";
  feeValue?: number;
}

export interface LeasePeriod {
  value?: number;
  unit?: "DAYS" | "WEEKS" | "MONTHS";
}

export interface LeaseRenewal {
  type?: "AUTOMATIC" | "MANUAL" | "NONE";
  noticeMonths?: number;
  terms?: string;
  rentIncreaseType?: string;
  rentIncreaseValue?: number;
}

export interface LeaseFormData {
  agreementDate?: string;
  landlord?: LeaseParty;
  tenant?: LeaseParty;
  premises?: LeasePremises;
  leaseStart?: string;
  leaseEnd?: string;
  minimumPeriod?: string;
  rent?: LeaseRent;
  deposit?: LeaseDeposit;
  utilitiesIncluded?: string[];
  additionalCharges?: { label: string; amount: number }[];
  latePayment?: LeaseLatePayment;
  additionalRestrictions?: string;
  facilitiesIncluded?: string[];
  facilityNotes?: string;
  maxOccupants?: number;
  occupantNames?: { name: string; relationship: string }[];
  tenantResponsibilities?: string;
  landlordResponsibilities?: string;
  approvedAlterations?: string;
  noticePeriod?: LeasePeriod;
  differentNotices?: boolean;
  tenantNotice?: LeasePeriod;
  landlordNotice?: LeasePeriod;
  earlyTerminationConditions?: string;
  additionalMoveOutConditions?: string;
  depositUsableFor?: string[];
  depositReturnDays?: number;
  settlementDeadline?: LeasePeriod;
  renewal?: LeaseRenewal;
  liabilityClauses?: string;
  generalProvisions?: string;
  signatureMethod?: "IN_PERSON" | "DIGITAL" | "LATER";
  landlordSignatureDate?: string;
  tenantSignatureDate?: string;
  status?: string;
}

// ── Helpers ─────────────────────────────────────────────────────────

function val(v: unknown, fallback = "—"): string {
  if (v === null || v === undefined || v === "") return fallback;
  return String(v);
}

function formatDate(v: unknown): string {
  if (!v) return "—";
  try {
    const d = new Date(String(v));
    if (isNaN(d.getTime())) return String(v);
    return d.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return String(v);
  }
}

function formatCurrency(v: unknown): string {
  if (v === null || v === undefined) return "—";
  const n = Number(v);
  if (isNaN(n)) return String(v);
  return `฿${n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function check(checked: boolean): string {
  return checked
    ? `<span style="color:#E7AE59;font-size:14px;">■</span>`
    : `<span style="color:#A8A29E;font-size:14px;">☐</span>`;
}

function filled(text: string): string {
  if (text === "—") return `<span style="color:#A8A29E;">${text}</span>`;
  return `<span style="color:#8B6520;font-weight:600;background:#FDF6EB;padding:1px 4px;border-radius:3px;">${text}</span>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function nl2br(str: string): string {
  return escapeHtml(str).replace(/\n/g, "<br/>");
}

// ── CSS ─────────────────────────────────────────────────────────────

const CSS = `
      @page {
        size: A4;
        margin: 20mm 18mm 25mm 18mm;
      }
    
      * { margin: 0; padding: 0; box-sizing: border-box; }
    
      body {
        font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 10pt;
        line-height: 1.5;
        color: #44403C;
        background: #fff;
      }
    
      .page { max-width: 210mm; margin: 0 auto; padding: 0; }
    
      /* Title */
      .doc-title {
        text-align: center;
        font-size: 17pt;
        font-weight: 700;
        color: #1C1917;
        margin-bottom: 4px;
      }
      .doc-intro {
        text-align: center;
        font-size: 9pt;
        color: #78716C;
        margin-bottom: 20px;
        line-height: 1.6;
      }
    
      /* Section heading */
      .section-head {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 22px;
        margin-bottom: 8px;
        page-break-after: avoid;
      }
      .section-num {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        border-radius: 6px;
        background: #FDF6EB;
        color: #E7AE59;
        font-weight: 700;
        font-size: 11pt;
        flex-shrink: 0;
      }
      .section-title {
        font-size: 12pt;
        font-weight: 700;
        color: #1C1917;
      }
    
      /* Subsection */
      .subsection-head {
        font-size: 10pt;
        font-weight: 600;
        color: #44403C;
        margin-top: 14px;
        margin-bottom: 4px;
        page-break-after: avoid;
      }
      .subsection-num {
        color: #A8A29E;
        font-weight: 400;
        font-size: 9pt;
        margin-right: 6px;
      }
    
      /* Body text */
      .body {
        font-size: 9.5pt;
        color: #44403C;
        line-height: 1.6;
        margin-bottom: 4px;
        text-align: justify;
      }
      .body b { color: #1C1917; }
    
      /* Bullet */
      .bullet {
        font-size: 9.5pt;
        color: #44403C;
        padding-left: 18px;
        margin-bottom: 2px;
        line-height: 1.5;
      }
      .bullet::before {
        content: "•";
        color: #E7AE59;
        font-weight: 700;
        margin-right: 6px;
        margin-left: -14px;
      }
    
      /* Parties table */
      .parties-table {
        width: 100%;
        border-collapse: separate;
        border-spacing: 0;
        border: 1px solid #E7E5E4;
        border-radius: 8px;
        overflow: hidden;
        margin-bottom: 20px;
      }
      .parties-table td {
        padding: 5px 14px;
        vertical-align: top;
        font-size: 9.5pt;
      }
      .parties-table .col-landlord { background: #FDF6EB; width: 50%; }
      .parties-table .col-tenant { background: #F5F5F4; width: 50%; }
      .parties-table .party-label {
        font-size: 8pt;
        color: #78716C;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        font-weight: 600;
        padding-top: 10px;
      }
      .parties-table .party-name {
        font-size: 11pt;
        font-weight: 700;
        color: #1C1917;
      }
      .parties-table .party-detail {
        font-size: 8.5pt;
        color: #78716C;
      }
    
      /* Field row */
      .field-row {
        display: flex;
        gap: 8px;
        margin-bottom: 3px;
        font-size: 9.5pt;
      }
      .field-label {
        color: #78716C;
        min-width: 140px;
        flex-shrink: 0;
        font-size: 8.5pt;
      }
      .field-value {
        color: #1C1917;
        font-weight: 600;
      }
    
      /* Checkbox row */
      .check-row {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-right: 16px;
        font-size: 9.5pt;
      }
    
      /* Divider */
      .divider {
        border: none;
        border-top: 1px solid #E7E5E4;
        margin: 16px 0;
      }
    
      /* Signature block */
      .sig-table {
        width: 100%;
        border-collapse: separate;
        border-spacing: 0;
        border: 1px solid #E7E5E4;
        border-radius: 8px;
        overflow: hidden;
      }
      .sig-table td {
        width: 50%;
        padding: 10px 16px;
        vertical-align: top;
        background: #F5F5F4;
        font-size: 9.5pt;
      }
      .sig-table td + td { border-left: 1px solid #E7E5E4; }
      .sig-table .sig-label { font-size: 8pt; color: #78716C; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600; }
      .sig-table .sig-line { border-bottom: 1px solid #A8A29E; height: 40px; margin: 10px 0 6px; }
      .sig-table .sig-name { font-weight: 600; color: #1C1917; }
      .sig-table .sig-date { color: #78716C; font-size: 8.5pt; }
      .sig-table .sig-method { color: #A8A29E; font-size: 8pt; margin-top: 4px; }
    
      /* Footer */
      .doc-footer {
        text-align: center;
        font-size: 7.5pt;
        color: #A8A29E;
        margin-top: 24px;
        padding-top: 10px;
        border-top: 1px solid #E7E5E4;
      }
    
      /* Print overrides */
      @media print {
        body { background: #fff; }
        .page { max-width: none; }
        .no-print { display: none !important; }
      }
    `;

// ── HTML Builder ────────────────────────────────────────────────────

export function buildLeaseHtml(data: LeaseFormData): string {
  const landlord = data.landlord ?? {};
  const tenant = data.tenant ?? {};
  const premises = data.premises ?? {};
  const rent = data.rent ?? {};
  const deposit = data.deposit ?? {};
  const latePayment = data.latePayment ?? {};
  const noticePeriod = data.noticePeriod ?? {};
  const settlement = data.settlementDeadline ?? {};
  const renewal = data.renewal ?? {};

  const furnStatus = val(premises.furnishingStatus);
  const purpose = val(premises.usePurpose);
  const sigMethod = val(data.signatureMethod);
  const sigMethodLabel: Record<string, string> = {
    IN_PERSON: "In-person signing",
    DIGITAL: "Digital signature",
    LATER: "To be signed later",
  };
  const renewalLabel: Record<string, string> = {
    AUTOMATIC: "Automatic",
    MANUAL: "Manual",
    NONE: "Not applicable",
  };

  return `<!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Lease Agreement — ${val(tenant.name, "Draft")}</title>
      <style>${CSS}</style>
    </head>
    <body>
    <div class="page">
    
      <!-- ============================================================ -->
      <!-- TITLE                                                         -->
      <!-- ============================================================ -->
      <div class="doc-title">Residential / Commercial Lease Agreement</div>
      <div class="doc-intro">
        This Shared Office Space Service Agreement (&ldquo;Agreement&rdquo;) is made and entered
        into on ${filled(formatDate(data.agreementDate))} by and between:
      </div>
    
      <!-- ============================================================ -->
      <!-- PARTIES                                                       -->
      <!-- ============================================================ -->
      <table class="parties-table">
        <tr>
          <td class="col-landlord party-label">Landlord</td>
          <td class="col-tenant party-label">Tenant</td>
        </tr>
        <tr>
          <td class="col-landlord party-name">${escapeHtml(val(landlord.name))}</td>
          <td class="col-tenant party-name">${escapeHtml(val(tenant.name))}</td>
        </tr>
        <tr>
          <td class="col-landlord party-detail">${escapeHtml(val(landlord.type, "Individual"))}</td>
          <td class="col-tenant party-detail">${escapeHtml(val(tenant.type, "Individual"))}</td>
        </tr>
        <tr>
          <td class="col-landlord party-detail">ID: ${escapeHtml(val(landlord.idNumber))}</td>
          <td class="col-tenant party-detail">ID: ${escapeHtml(val(tenant.idNumber))}</td>
        </tr>
        <tr>
          <td class="col-landlord party-detail">Tel: ${escapeHtml(val(landlord.phone))}</td>
          <td class="col-tenant party-detail">Tel: ${escapeHtml(val(tenant.phone))}</td>
        </tr>
        <tr>
          <td class="col-landlord party-detail">${escapeHtml(val(landlord.email))}</td>
          <td class="col-tenant party-detail">${escapeHtml(val(tenant.email))}</td>
        </tr>
        <tr>
          <td class="col-landlord party-detail">${escapeHtml(val(landlord.address))}</td>
          <td class="col-tenant party-detail">${escapeHtml(val(tenant.address))}</td>
        </tr>
      </table>
    
      <!-- ============================================================ -->
      <!-- 1. PREMISES                                                   -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">1</span>
        <span class="section-title">Premises</span>
      </div>
    
      <div class="subsection-head">
        <span class="subsection-num">1.1</span>Premises Description
      </div>
      <div class="field-row">
        <span class="field-label">Unit Number:</span>
        <span class="field-value">${val(premises.unitId)}</span>
      </div>
      <div class="body">
        The Landlord hereby agrees to lease to the Tenant, and the Tenant agrees
        to lease from the Landlord, the above-referenced premises (&ldquo;Premises&rdquo;).
      </div>
    
      <div class="subsection-head">
        <span class="subsection-num">1.2</span>Furnishing and Condition
      </div>
      <div class="body">
        Furnishing Status:&nbsp;&nbsp;
        <span class="check-row">${check(furnStatus === "FULL")} Fully Furnished</span>
        <span class="check-row">${check(furnStatus === "PARTIAL")} Partially Furnished</span>
        <span class="check-row">${check(furnStatus === "NONE")} Unfurnished</span>
      </div>
      ${premises.includedItems ? `<div class="body">Included Items: ${escapeHtml(val(premises.includedItems))}</div>` : ""}
    
      <div class="subsection-head">
        <span class="subsection-num">1.3</span>Use of Premises
      </div>
      <div class="body">
        The Premises shall be used solely for:&nbsp;&nbsp;
        <span class="check-row">${check(purpose === "RESIDENTIAL")} Residential purposes</span>
        <span class="check-row">${check(purpose === "COMMERCIAL")} Commercial purposes</span>
      </div>
      ${purpose === "COMMERCIAL" && premises.commercialUseDetails ? `<div class="body">Specify: ${escapeHtml(val(premises.commercialUseDetails))}</div>` : ""}
      <div class="body">The Tenant shall not use the Premises for any unlawful or unauthorized purpose.</div>
    
      <div class="subsection-head">
        <span class="subsection-num">1.4</span>Possession
      </div>
      <div class="body">
        Possession of the Premises shall be granted to the Tenant on ${filled(formatDate(premises.possessionDate))},
        subject to the terms and conditions of this Agreement.
      </div>
    
      <!-- ============================================================ -->
      <!-- 2. LEASE TERM                                                 -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">2</span>
        <span class="section-title">Lease Term</span>
      </div>
      <div class="body">
        The lease shall commence on ${filled(formatDate(data.leaseStart))}
        and shall end on ${filled(formatDate(data.leaseEnd))}.
      </div>
      ${data.minimumPeriod ? `<div class="body">Minimum lease period: <b>${escapeHtml(val(data.minimumPeriod))}</b></div>` : ""}
    
      <!-- ============================================================ -->
      <!-- 3. RENT AND PAYMENT TERMS                                     -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">3</span>
        <span class="section-title">Rent and Payment Terms</span>
      </div>
    
      <div class="subsection-head">
        <span class="subsection-num">3.1</span>Monthly Rent
      </div>
      <div class="body">
        The Tenant agrees to pay rent of ${filled(formatCurrency(rent.amount))} per month.
      </div>
    
      <div class="subsection-head">
        <span class="subsection-num">3.2</span>Payment Due Date
      </div>
      <div class="body">
        Rent shall be paid on or before the <b>${val(rent.paymentDueDay)}</b> of each month.
      </div>
    
      <div class="subsection-head">
        <span class="subsection-num">3.3</span>Security Deposit
      </div>
      <div class="body">
        A security deposit of ${filled(formatCurrency(deposit.amount))}
        (Equivalent to <b>${val(deposit.months)}</b> month(s) of rent).
      </div>
    
      <div class="subsection-head">
        <span class="subsection-num">3.4</span>Payment Method
      </div>
      <div class="body">
        ${escapeHtml(formatPaymentMethodsLine(rent.paymentMethods))}
      </div>
      ${buildLeasePaymentDetailsHtml(rent.paymentMethods, rent.bankDetails)}
    
      <div class="subsection-head">
        <span class="subsection-num">3.5</span>Utilities and Additional Charges
      </div>
      ${data.utilitiesIncluded?.length ? `<div class="body">Utilities included: ${escapeHtml(data.utilitiesIncluded.join(", "))}</div>` : ""}
      ${data.additionalCharges?.length ? data.additionalCharges.map((ch) => `<div class="bullet">${escapeHtml(val(ch.label))}: ${formatCurrency(ch.amount)}</div>`).join("\n") : ""}
    
      <!-- ============================================================ -->
      <!-- 4. USE AND RESTRICTIONS                                       -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">4</span>
        <span class="section-title">Use and Restrictions</span>
      </div>
      <div class="body">The Tenant agrees:</div>
      <div class="bullet">Not to sublease without written consent</div>
      <div class="bullet">Not to conduct illegal activities</div>
      <div class="bullet">To comply with building rules</div>
      ${data.additionalRestrictions ? `<div class="body" style="margin-top:6px;">Additional conditions: ${escapeHtml(val(data.additionalRestrictions))}</div>` : ""}
    
      <!-- ============================================================ -->
      <!-- 5. FACILITIES AND COMMON AREAS                                -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">5</span>
        <span class="section-title">Facilities and Common Areas</span>
      </div>
      ${data.facilitiesIncluded?.length ? `<div class="body">The Tenant may use the following shared facilities: ${escapeHtml(data.facilitiesIncluded.join(", "))}</div>` : `<div class="body">—</div>`}
      ${data.facilityNotes ? `<div class="body">${escapeHtml(val(data.facilityNotes))}</div>` : ""}
    
      <!-- ============================================================ -->
      <!-- 6. OCCUPANCY                                                  -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">6</span>
        <span class="section-title">Occupancy</span>
      </div>
      <div class="body">
        Number of occupants allowed: <b>${val(data.maxOccupants)}</b>
      </div>
      ${data.occupantNames?.length ? data.occupantNames.map((o) => `<div class="bullet">${escapeHtml(val(o.name))} (${escapeHtml(val(o.relationship))})</div>`).join("\n") : ""}
    
      <!-- ============================================================ -->
      <!-- 7. MAINTENANCE AND REPAIRS                                    -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">7</span>
        <span class="section-title">Maintenance and Repairs</span>
      </div>
      <div class="body"><b>Tenant responsibilities:</b> ${escapeHtml(val(data.tenantResponsibilities))}</div>
      <div class="body"><b>Landlord responsibilities:</b> ${escapeHtml(val(data.landlordResponsibilities))}</div>
    
      <!-- ============================================================ -->
      <!-- 8. SECURITY DEPOSIT CONDITIONS                                -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">8</span>
        <span class="section-title">Security Deposit Conditions</span>
      </div>
      <div class="body">The security deposit may be used for:</div>
      <div class="bullet">Unpaid rent</div>
      <div class="bullet">Damages beyond normal wear and tear</div>
      ${data.depositUsableFor?.length ? data.depositUsableFor.map((item) => `<div class="bullet">${escapeHtml(item)}</div>`).join("\n") : ""}
      <div class="body">
        Remaining balance shall be returned within <b>${val(data.depositReturnDays)} days</b> after move-out.
      </div>
    
      <!-- ============================================================ -->
      <!-- 9. LATE PAYMENT                                               -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">9</span>
        <span class="section-title">Late Payment</span>
      </div>
      <div class="body">
        Late payment fee: ${latePayment.feeType === "FIXED" ? filled(formatCurrency(latePayment.feeValue)) : latePayment.feeType === "PERCENTAGE" ? `<b>${val(latePayment.feeValue)}%</b> of monthly rent` : "—"}
      </div>
      <div class="body">Grace period: <b>${val(latePayment.gracePeriodDays)} days</b></div>
    
      <!-- ============================================================ -->
      <!-- 10. ALTERATIONS                                               -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">10</span>
        <span class="section-title">Alterations</span>
      </div>
      <div class="body">
        The Tenant shall not make any alterations without prior written consent from the Landlord.
      </div>
      ${data.approvedAlterations ? `<div class="body">Approved alterations: ${escapeHtml(val(data.approvedAlterations))}</div>` : ""}
    
      <!-- ============================================================ -->
      <!-- 11. TERMINATION                                               -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">11</span>
        <span class="section-title">Termination</span>
      </div>
    
      <div class="subsection-head">
        <span class="subsection-num">11.1</span>Notice Period
      </div>
      <div class="body">
        Either party must give notice of <b>${val(noticePeriod.value)} ${val(noticePeriod.unit, "days").toLowerCase()}</b>.
      </div>
    
      <div class="subsection-head">
        <span class="subsection-num">11.2</span>Early Termination Conditions
      </div>
      <div class="body">${escapeHtml(val(data.earlyTerminationConditions))}</div>
    
      <div class="subsection-head">
        <span class="subsection-num">11.3</span>Move-out Condition
      </div>
      <div class="body">
        The Tenant must return the Premises in good condition, subject to fair wear and tear.
      </div>
      ${data.additionalMoveOutConditions ? `<div class="body">Additional conditions: ${escapeHtml(val(data.additionalMoveOutConditions))}</div>` : ""}
    
      <!-- ============================================================ -->
      <!-- 12. FINANCIAL SETTLEMENT                                      -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">12</span>
        <span class="section-title">Financial Settlement</span>
      </div>
      <div class="body">
        All outstanding payments must be settled within <b>${val(settlement.value)} ${val(settlement.unit, "days").toLowerCase()}</b>
        of the lease end date.
      </div>
      <div class="body">The Premises shall not be considered vacated until settlement is completed.</div>
    
      <!-- ============================================================ -->
      <!-- 13. RENEWAL                                                   -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">13</span>
        <span class="section-title">Renewal</span>
      </div>
      <div class="body">Renewal option: <b>${renewalLabel[val(renewal.type, "NONE")] ?? val(renewal.type)}</b></div>
      ${renewal.type !== "NONE" && renewal.noticeMonths ? `<div class="body">Notice for renewal: ${val(renewal.noticeMonths)} month(s) before lease end</div>` : ""}
      ${renewal.terms ? `<div class="body">Terms: ${escapeHtml(val(renewal.terms))}</div>` : ""}
      <div class="body">A new agreement must be executed upon renewal.</div>
    
      <!-- ============================================================ -->
      <!-- 14. LIABILITY                                                 -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">14</span>
        <span class="section-title">Liability</span>
      </div>
      <div class="body">${escapeHtml(val(data.liabilityClauses))}</div>
    
      <!-- ============================================================ -->
      <!-- 15. GENERAL PROVISIONS                                        -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">15</span>
        <span class="section-title">General Provisions</span>
      </div>
      <div class="body">${escapeHtml(val(data.generalProvisions))}</div>
    
      <!-- ============================================================ -->
      <!-- 16. CONFIDENTIALITY                                           -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">16</span>
        <span class="section-title">Confidentiality and Legal Cooperation</span>
      </div>
      <div class="body">
        The landlord shall keep Tenant information confidential but may cooperate
        with legal authorities upon lawful request.
      </div>
    
      <!-- ============================================================ -->
      <!-- 17. INDEMNIFICATION                                           -->
      <!-- ============================================================ -->
      <div class="section-head">
        <span class="section-num">17</span>
        <span class="section-title">Indemnification</span>
      </div>
      <div class="body">
        Tenant shall indemnify the Landlord against damages arising from
        Tenant&rsquo;s breach or wrongful acts.
      </div>
    
      <!-- ============================================================ -->
      <!-- SIGNATURES                                                    -->
      <!-- ============================================================ -->
      <hr class="divider" style="margin-top:28px;" />
    
      <div class="section-head">
        <span class="section-num" style="background:none;color:#1C1917;">✍</span>
        <span class="section-title">Signatures</span>
      </div>
      <div class="body" style="margin-bottom:16px;">
        IN WITNESS WHEREOF, the Parties have executed this Agreement as of the date first written above.
      </div>
    
      <table class="sig-table">
        <tr>
          <td>
            <div class="sig-label">Landlord</div>
            <div class="sig-line"></div>
            <div class="sig-name">${escapeHtml(val(landlord.name))}</div>
            <div class="sig-date">Date: ${formatDate(data.landlordSignatureDate)}</div>
            <div class="sig-method">${sigMethodLabel[sigMethod] ?? sigMethod}</div>
          </td>
          <td>
            <div class="sig-label">Tenant</div>
            <div class="sig-line"></div>
            <div class="sig-name">${escapeHtml(val(tenant.name))}</div>
            <div class="sig-date">Date: ${formatDate(data.tenantSignatureDate)}</div>
            <div class="sig-method">${sigMethodLabel[sigMethod] ?? sigMethod}</div>
          </td>
        </tr>
      </table>
    
      <!-- ============================================================ -->
      <!-- FOOTER                                                        -->
      <!-- ============================================================ -->
      <div class="doc-footer">
        Generated on ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
        &bull; Status: ${val(data.status, "DRAFT")}
      </div>
    
    </div>
    </body>
    </html>`;
}

// ── Print / Download ────────────────────────────────────────────────

/**
 * Opens a new window with the lease agreement and triggers the
 * browser print dialog. User can "Save as PDF" from there.
 */
export function printLeasePdf(data: LeaseFormData): void {
  const html = buildLeaseHtml(data);
  const win = window.open("", "_blank");
  if (!win) {
    alert("Please allow popups to generate the PDF.");
    return;
  }
  win.document.write(html);
  win.document.close();

  // Wait for styles to apply, then trigger print
  win.onload = () => {
    setTimeout(() => {
      win.print();
    }, 300);
  };
}

/**
 * Downloads the HTML as a .html file (useful for server-side
 * conversion or archiving).
 */
export function downloadLeaseHtml(
  data: LeaseFormData,
  filename = "lease-agreement.html",
): void {
  const html = buildLeaseHtml(data);
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
