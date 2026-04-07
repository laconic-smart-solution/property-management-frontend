function splitOrigins(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getTrustedReturnOrigins(): string[] {
  const fromEnv = splitOrigins(import.meta.env.VITE_TRUSTED_RETURN_ORIGINS);
  if (fromEnv.length > 0) return fromEnv;

  const admin = import.meta.env.VITE_ADMIN_APP_URL?.replace(/\/$/, "") ?? "";
  const customer =
    import.meta.env.VITE_CUSTOMER_APP_URL?.replace(/\/$/, "") ?? "";
  const legacyAuth =
    import.meta.env.VITE_AUTH_APP_URL?.replace(/\/$/, "") ?? "";

  const out: string[] = [];
  for (const base of [admin, customer, legacyAuth]) {
    if (!base) continue;
    try {
      out.push(new URL(base).origin);
    } catch {
      /* ignore */
    }
  }
  if (typeof window !== "undefined") {
    out.push(window.location.origin);
  }
  return [...new Set(out)];
}

export function defaultRedirectForRole(role: "admin" | "customer"): string {
  const admin = import.meta.env.VITE_ADMIN_APP_URL?.replace(/\/$/, "") ?? "";
  const customer =
    import.meta.env.VITE_CUSTOMER_APP_URL?.replace(/\/$/, "") ?? "";

  if (role === "admin") {
    if (admin) return `${admin}/`;
    if (typeof window !== "undefined") return `${window.location.origin}/`;
    return "/";
  }
  if (customer) return `${customer}/`;
  if (typeof window !== "undefined") return `${window.location.origin}/`;
  return "/";
}

export function adminOrigin(): string {
  const u = import.meta.env.VITE_ADMIN_APP_URL ?? "";
  try {
    return new URL(u).origin;
  } catch {
    return "";
  }
}

export function customerOrigin(): string {
  const u = import.meta.env.VITE_CUSTOMER_APP_URL ?? "";
  try {
    return new URL(u).origin;
  } catch {
    return "";
  }
}
