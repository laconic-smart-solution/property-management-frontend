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

function splitName(name: string): { firstName: string; lastName: string } {
  const cleaned = name.trim();
  if (!cleaned) return { firstName: "Customer", lastName: "" };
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

export function toCustomerUserView(session: AuthSession | null): CustomerUserView {
  const rawName = session?.user.name ?? "Customer User";
  const { firstName, lastName } = splitName(rawName);
  return {
    fullName: rawName,
    firstName,
    lastName,
    initials: buildInitials(firstName, lastName),
    email: session?.user.email ?? "—",
    phone: session?.user.phoneNumber?.trim() || "—",
    avatarUrl:
      session?.user.avatarUrl ??
      session?.user.profilePictureUrl ??
      null,
  };
}
