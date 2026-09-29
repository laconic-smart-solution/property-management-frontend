export function generateSecurePassword(): string {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*";
  let pass = "";
  for (let i = 0; i < 10; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass;
}

export function generateDefaultUsername(nameOrEmail: string): string {
  const cleaned = nameOrEmail
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 10);
  const suffix = Math.floor(100 + Math.random() * 900);
  return cleaned ? `${cleaned}_${suffix}` : `user_${suffix}`;
}

export function resolveWalkInNames(
  fullName: string,
  customerType: "INDIVIDUAL" | "CORPORATE",
): { firstName: string; lastName: string } {
  const trimmed = fullName.trim();
  if (customerType === "CORPORATE") {
    return {
      firstName: trimmed || "Corporate",
      lastName: "(Company)",
    };
  }

  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { firstName: "Walk-in", lastName: "Guest" };
  }
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: "" };
  }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}
