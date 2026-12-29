import { Button } from "@repo/ui";
import { KeyRound, RefreshCw } from "lucide-react";
import { useState } from "react";
import { extractApiErrorMessage } from "../shared/api/extract-api-error-message";
import { bookingService } from "../shared/services/booking.service";
import type { WalkInPass } from "../shared/types/booking.types";

function formatExpiry(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  // The door is in Bangkok, wherever this browser is.
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  });
}

/** Door PIN of a confirmed day-pass booking. Give it a `key` per booking. */
export function WalkInPassPanel({
  bookingReference,
  initialPass,
}: {
  bookingReference: string;
  initialPass?: WalkInPass;
}) {
  const [pass, setPass] = useState<WalkInPass | undefined>(initialPass);
  const [loading, setLoading] = useState(false);

  async function requestPin() {
    setLoading(true);
    try {
      setPass(await bookingService.issueWalkInPass(bookingReference));
    } catch (e: unknown) {
      setPass({ status: "FAILED", message: extractApiErrorMessage(e) });
    } finally {
      setLoading(false);
    }
  }

  if (pass?.status === "ISSUED") {
    return (
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3">
            <p className="text-xs font-medium text-teal-700">1. User ID</p>
            <p className="font-mono text-2xl font-semibold tracking-widest text-teal-900">
              {pass.keypad_id}
            </p>
          </div>
          <div className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3">
            <p className="text-xs font-medium text-teal-700">2. PIN</p>
            <p className="font-mono text-2xl font-semibold tracking-widest text-teal-900">
              {pass.pin}
            </p>
          </div>
        </div>
        <p className="text-sm text-stone-700">
          At the door keypad: type the User ID, press OK, type the PIN, press OK.
        </p>
        {pass.expires_at ? (
          <p className="text-sm text-stone-500">
            Works until {formatExpiry(pass.expires_at)} (Bangkok time)
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {loading ? (
        <p role="status" className="text-sm text-stone-600">
          Contacting the door system. This can take up to a minute…
        </p>
      ) : pass ? (
        <p
          role="status"
          className={
            pass.status === "FAILED"
              ? "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              : "rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-sm text-orange-800"
          }
        >
          {pass.status === "FAILED" ? "No PIN yet: " : "No PIN: "}
          {pass.message || "unknown reason"}
        </p>
      ) : (
        <p className="text-sm text-stone-600">
          Get the keypad PIN for this guest. Asking again gives the same PIN.
        </p>
      )}
      <Button type="button" size="sm" disabled={loading} onClick={() => void requestPin()}>
        {pass ? <RefreshCw className="size-3.5" /> : <KeyRound className="size-3.5" />}
        {loading ? "Please wait…" : pass ? "Try again" : "Get door PIN"}
      </Button>
    </div>
  );
}
