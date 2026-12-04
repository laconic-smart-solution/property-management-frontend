/**
 * Single source of truth for the customer-facing brand.
 *
 * The brand name is not final yet — edit the values below and every place that
 * shows the name (header logo, footer, copyright, marketing copy) updates.
 */
export const BRAND = {
  /** Full brand name shown next to the logo mark and in the footer. */
  name: "Customer portal",
  /** 1–2 letters rendered inside the logo mark. */
  initials: "CP",
  /** Short line under the brand in the footer / marketing blocks. */
  tagline: "Your workspace, beautifully managed.",
  /** Longer description for the footer on desktop. */
  description:
    "Book, manage, and pay for co-working spaces, meeting rooms, and private offices with ease.",
} as const;

export const BRAND_NAME = BRAND.name;
export const BRAND_INITIALS = BRAND.initials;
