import type { OrganizationDto } from "@/shared/types/organization.types";
import { companyTaxIdDigitsOnly } from "@/lib/organization-company-tax-id";
import type { InvoiceFormValues } from "./invoice-form.schema";
import type { TaxInvoiceFormValues } from "./tax-invoice-form.schema";

/**
 * Overlay seller / registration fields from the active organization directory.
 *
 * Lily tax-invoice prefill sets seller address from the booked unit’s property
 * (building lines + project + city). When org data is loaded we prefer
 * {@link OrganizationDto.registeredAddress} and related org fields so the
 * legal seller block matches organization settings.
 */
export function mergeOrganizationSellerProfile<
  T extends TaxInvoiceFormValues | InvoiceFormValues,
>(values: T, org: OrganizationDto): T {
  const isEmptyDisplay = (s: string | undefined): boolean => {
    const t = (s ?? "").trim();
    return t === "" || t === "—" || t === "-";
  };

  const preferOrg = (
    orgVal: string | null | undefined,
    current: string | undefined,
  ): string => {
    const o = (orgVal ?? "").trim();
    if (o) return o;
    const c = (current ?? "").trim();
    return isEmptyDisplay(c) ? "" : c;
  };

  const orgTaxDigits = companyTaxIdDigitsOnly(org.companyTaxId);
  const taxId =
    orgTaxDigits.length === 13
      ? orgTaxDigits
      : (values.seller.taxId ?? "").trim();

  const formatOrgCompanyName = (rawName: string | null | undefined): string => {
    const name = (rawName ?? "").trim();
    if (!name) return "";
    if (/\((?:head office|สำนักงานใหญ่)\)$/i.test(name)) {
      return name;
    }
    return `${name} (Head Office)`;
  };

  return {
    ...values,
    seller: {
      ...values.seller,
      companyName: preferOrg(formatOrgCompanyName(org.name), values.seller.companyName),
      taxId,
      address: preferOrg(org.registeredAddress, values.seller.address),
      phone: preferOrg(org.contactPhone, values.seller.phone),
      email: preferOrg(org.contactEmail, values.seller.email),
      logoUrl: preferOrg(org.logoUrl, values.seller.logoUrl),
      stampImageUrl: preferOrg(org.stampImageUrl, values.seller.stampImageUrl),
      signatoryName: preferOrg(org.signatoryName, values.seller.signatoryName),
      signatoryNameEn: preferOrg(org.signatoryNameEn, values.seller.signatoryNameEn),
    },
  };
}
