import { ExternalLink } from "lucide-react";
import { Button } from "@repo/ui";

/** Shown when the browser blocked the Payni checkout popup. */
export function PayniPopupBlockedNotice({
  url,
  onDismiss,
}: {
  url: string;
  onDismiss: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-brass/40 bg-brass-soft p-3 text-sm text-brass-ink sm:flex-row sm:items-center sm:justify-between"
    >
      <p>Your browser blocked the payment window. Open the secure payment page to continue.</p>
      <div className="flex shrink-0 gap-2">
        <Button asChild size="sm" className="gap-1.5">
          <a href={url} target="_blank" rel="noreferrer">
            <ExternalLink className="size-3.5" aria-hidden />
            Open payment page
          </a>
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDismiss}>
          Dismiss
        </Button>
      </div>
    </div>
  );
}
