/** Mirrors persisted `rent.bankDetails` JSON from lease forms (tenant / customer). */
export type LeasePaymentDetails = {
  bankAccountName: string;
  bankAccountNumber: string;
  bankBranch: string;
  creditCardNumber: string;
  creditCardExpiration: string;
  creditCardCvc: string;
  cashReceiverName: string;
};

const EMPTY: LeasePaymentDetails = {
  bankAccountName: "",
  bankAccountNumber: "",
  bankBranch: "",
  creditCardNumber: "",
  creditCardExpiration: "",
  creditCardCvc: "",
  cashReceiverName: "",
};

const METHOD_LABEL: Record<string, string> = {
  BANK_TRANSFER: "Bank transfer",
  CREDIT_CARD: "Credit card",
  CASH: "Cash",
};

function normalizeMethodCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "_");
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Human-readable payment method line for the agreement (e.g. "Credit card"). */
export function formatPaymentMethodsLine(methods: string[] | undefined): string {
  if (!methods?.length) return "—";
  return methods
    .map((m) => {
      const code = normalizeMethodCode(m);
      if (METHOD_LABEL[code]) return METHOD_LABEL[code];
      return code
        .toLowerCase()
        .split("_")
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
    })
    .join(", ");
}

export function parseLeasePaymentDetails(raw?: string | null): LeasePaymentDetails {
  if (!raw || raw.trim().length === 0) {
    return { ...EMPTY };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<Record<keyof LeasePaymentDetails, unknown>>;
    return {
      bankAccountName:
        typeof parsed.bankAccountName === "string" ? parsed.bankAccountName : "",
      bankAccountNumber:
        typeof parsed.bankAccountNumber === "string" ? parsed.bankAccountNumber : "",
      bankBranch: typeof parsed.bankBranch === "string" ? parsed.bankBranch : "",
      creditCardNumber:
        typeof parsed.creditCardNumber === "string" ? parsed.creditCardNumber : "",
      creditCardExpiration:
        typeof parsed.creditCardExpiration === "string"
          ? parsed.creditCardExpiration
          : "",
      creditCardCvc:
        typeof parsed.creditCardCvc === "string" ? parsed.creditCardCvc : "",
      cashReceiverName:
        typeof parsed.cashReceiverName === "string" ? parsed.cashReceiverName : "",
    };
  } catch {
    if (raw.trimStart().startsWith("{")) {
      return { ...EMPTY };
    }
    return { ...EMPTY, bankAccountName: raw };
  }
}

function maskCardNumber(digits: string): string {
  const d = digits.replace(/\D/g, "");
  if (!d) return "";
  if (d.length <= 4) return `•••• ${d}`;
  return `•••• •••• •••• ${d.slice(-4)}`;
}

function detailRow(label: string, value: string): string {
  return `<div class="field-row"><span class="field-label">${escapeHtml(label)}</span><span class="field-value">${escapeHtml(value)}</span></div>`;
}

type DetailMode = "BANK" | "CARD" | "CASH" | "NONE";

function resolveDetailMode(
  methods: string[],
  d: LeasePaymentDetails,
): DetailMode {
  const primary = methods[0] ? normalizeMethodCode(methods[0]) : "";
  if (primary === "BANK_TRANSFER") return "BANK";
  if (primary === "CREDIT_CARD") return "CARD";
  if (primary === "CASH") return "CASH";
  if (d.creditCardNumber.trim()) return "CARD";
  if (
    d.bankAccountNumber.trim() ||
    d.bankAccountName.trim() ||
    d.bankBranch.trim()
  ) {
    return "BANK";
  }
  if (d.cashReceiverName.trim()) return "CASH";
  return "NONE";
}

/**
 * HTML fragment (field rows / body) for section 3.4 — never dumps raw JSON.
 * Card security codes are never included; card numbers are masked.
 */
export function buildLeasePaymentDetailsHtml(
  paymentMethods: string[] | undefined,
  bankDetailsRaw: string | undefined | null,
): string {
  const raw = bankDetailsRaw?.trim() ?? "";
  if (!raw) return "";

  const details = parseLeasePaymentDetails(raw);
  const methods = paymentMethods ?? [];
  const mode = resolveDetailMode(methods, details);

  if (mode === "NONE") {
    const looksLikeBrokenJson =
      raw.trimStart().startsWith("{") &&
      Object.values(details).every((v) => !v.trim());
    if (looksLikeBrokenJson) {
      return `<div class="body" style="margin-top:6px;color:#78716C;">Payment method details could not be displayed.</div>`;
    }
    if (details.bankAccountName.trim()) {
      return `<div class="body" style="margin-top:6px;">${escapeHtml(details.bankAccountName)}</div>`;
    }
    return "";
  }

  const rows: string[] = [];
  if (mode === "BANK") {
    if (details.bankAccountName.trim()) {
      rows.push(detailRow("Account name", details.bankAccountName.trim()));
    }
    if (details.bankBranch.trim()) {
      rows.push(detailRow("Branch", details.bankBranch.trim()));
    }
    if (details.bankAccountNumber.trim()) {
      rows.push(detailRow("Account number", details.bankAccountNumber.trim()));
    }
  } else if (mode === "CARD") {
    if (details.creditCardNumber.trim()) {
      rows.push(
        detailRow("Card number", maskCardNumber(details.creditCardNumber.trim())),
      );
    }
    if (details.creditCardExpiration.trim()) {
      rows.push(detailRow("Expires", details.creditCardExpiration.trim()));
    }
  } else if (mode === "CASH") {
    if (details.cashReceiverName.trim()) {
      rows.push(detailRow("Pay to", details.cashReceiverName.trim()));
    }
  }

  if (rows.length === 0) return "";
  return `<div class="body" style="margin-top:8px;">${rows.join("")}</div>`;
}
