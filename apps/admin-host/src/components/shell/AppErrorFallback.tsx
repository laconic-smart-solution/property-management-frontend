import { AlertTriangle, Copy } from "lucide-react";
import { Button } from "@repo/ui";

const MISSING_PROVIDER_RE = /^(.+?) must be used within (.+)$/i;

type MissingProviderMatch = {
  hook: string;
  provider: string;
};

function parseMissingProvider(message: string): MissingProviderMatch | null {
  const match = MISSING_PROVIDER_RE.exec(message.trim());
  if (!match) return null;
  const hook = match[1]?.trim();
  const provider = match[2]?.trim();
  if (!hook || !provider) return null;
  return { hook, provider };
}

function getErrorMessage(error: unknown): string {
  if (error == null) return "An unexpected error occurred.";
  if (error instanceof Error) {
    return error.message?.trim() || "An unexpected error occurred.";
  }
  if (typeof error === "string" && error.trim()) return error.trim();
  return "An unexpected error occurred.";
}

function getErrorStack(error: unknown): string | undefined {
  if (error instanceof Error && typeof error.stack === "string" && error.stack.trim()) {
    return error.stack;
  }
  return undefined;
}

async function copyErrorToClipboard(error: unknown): Promise<void> {
  const message = getErrorMessage(error);
  const stack = getErrorStack(error);
  const text = stack ? `${message}\n\n${stack}` : message;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Clipboard can be blocked; never throw from inside an error boundary fallback.
  }
}

export type AppErrorFallbackProps = {
  error: unknown;
  onRetry: () => void;
};

/**
 * Root ErrorBoundary fallback for admin-host. Tuned for wiring/dev errors
 * (e.g. missing context providers), with a diagnostic tree when the message
 * matches the project's "X must be used within Y" convention.
 */
export function AppErrorFallback({ error, onRetry }: AppErrorFallbackProps) {
  const message = getErrorMessage(error);
  const missing = parseMissingProvider(message);

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 rounded-lg border border-amber-200 bg-amber-50/90 px-6 py-10 text-center text-amber-950"
    >
      <span
        className="rounded-full bg-amber-100/80 p-3 ring-1 ring-black/5"
        aria-hidden
      >
        <AlertTriangle className="size-10 text-amber-600" />
      </span>

      <div className="space-y-2">
        <h3 className="text-lg font-semibold">Couldn&apos;t load this view.</h3>
        {missing ? (
          <p className="max-w-md text-sm opacity-90">
            This is a wiring issue, not a data problem — your work wasn&apos;t
            affected.
          </p>
        ) : null}
      </div>

      <pre
        className="w-full max-w-lg overflow-x-auto rounded-md border border-amber-200/80 bg-amber-100/50 px-4 py-3 text-left font-mono text-xs leading-relaxed text-amber-950"
        tabIndex={0}
      >
        {missing ? (
          <>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="line-through decoration-amber-700/70">
                {missing.provider}
              </span>
              <span className="rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-sans font-medium tracking-wide text-amber-900 uppercase">
                missing
              </span>
            </div>
            <div className="mt-1 pl-3 text-amber-900/90">
              <span className="text-amber-700/70" aria-hidden>
                └{" "}
              </span>
              {missing.hook}
            </div>
          </>
        ) : (
          message
        )}
      </pre>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            void copyErrorToClipboard(error);
          }}
        >
          <Copy className="size-3.5" aria-hidden />
          Copy error
        </Button>
      </div>
    </div>
  );
}
