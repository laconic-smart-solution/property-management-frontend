/**
 * Resolves API / network errors to a single user-facing string.
 * Same pattern as property-management `shared/api/extract-api-error-message.ts`.
 */
function extractBalancedJsonStrings(input: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < input.length) {
    if (input[i] !== "{") {
      i++;
      continue;
    }
    let depth = 0;
    const start = i;
    for (; i < input.length; i++) {
      const c = input[i];
      if (c === "{") depth++;
      else if (c === "}") {
        depth--;
        if (depth === 0) {
          out.push(input.slice(start, i + 1));
          i++;
          break;
        }
      }
    }
  }
  return out;
}

function deepestMessagesFromText(text: string): string[] {
  const collected: string[] = [];
  for (const blob of extractBalancedJsonStrings(text)) {
    try {
      const parsed = JSON.parse(blob) as { message?: unknown };
      if (typeof parsed.message === "string" && parsed.message.trim()) {
        collected.push(parsed.message.trim());
      }
    } catch {
      // ignore invalid JSON fragments
    }
  }
  return collected;
}

export function extractApiErrorMessage(error: unknown): string {
  const fallback = "Something went wrong. Please try again.";

  if (typeof error !== "object" || error === null) {
    return fallback;
  }

  const ax = error as {
    response?: { data?: unknown; status?: number };
    message?: string;
  };

  if (ax.response?.data !== undefined) {
    const data = ax.response.data;

    if (typeof data === "string" && data.trim()) {
      const nested = deepestMessagesFromText(data);
      if (nested.length > 0) return nested[nested.length - 1]!;
      return data.trim();
    }

    if (data && typeof data === "object" && "message" in data) {
      const raw = (data as { message?: unknown }).message;
      if (typeof raw === "string" && raw.trim()) {
        const nested = deepestMessagesFromText(raw);
        if (nested.length > 0) return nested[nested.length - 1]!;
        return raw.trim();
      }
    }
  }

  const status = ax.response?.status;
  if (status === 401) {
    return "Session expired. Please sign in again.";
  }

  if (typeof ax.message === "string" && ax.message.trim()) {
    return ax.message.trim();
  }

  return fallback;
}
