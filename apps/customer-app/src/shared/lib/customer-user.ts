import type { AuthSession } from "@repo/auth-shared";

export type CustomerUserView = {
  fullName: string;
  firstName: string;
  lastName: string;
  initials: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
};

function looksLikeEmail(value: string): boolean {
  return value.includes("@");
}

function splitName(name: string): { firstName: string; lastName: string } {
  const cleaned = name.trim();
  if (!cleaned) return { firstName: "", lastName: "" };
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return { firstName: parts[0], lastName: "" };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

function buildInitials(firstName: string, lastName: string): string {
  const a = firstName.charAt(0).toUpperCase();
  const b = lastName.charAt(0).toUpperCase();
  return `${a}${b}`.trim() || "CU";
}

/** Display / first name safe for greetings — null if missing or email-like. */
export function customerGreetingName(user: CustomerUserView): string | null {
  const first = user.firstName.trim();
  if (first && !looksLikeEmail(first)) return first;
  return null;
}

export function toCustomerUserView(session: AuthSession | null): CustomerUserView {
  const rawName = session?.user.name?.trim() ?? "";
  const email = session?.user.email?.trim() ?? "";
  // Never treat an email (or empty) as a display / first name.
  const usableName = rawName && !looksLikeEmail(rawName) ? rawName : "";
  const { firstName, lastName } = splitName(usableName);
  return {
    fullName: usableName || email || "Customer",
    firstName,
    lastName,
    initials: buildInitials(firstName, lastName),
    email: email || "—",
    phone: session?.user.phoneNumber?.trim() || "—",
    avatarUrl:
      session?.user.avatarUrl ??
      session?.user.profilePictureUrl ??
      null,
  };
}
