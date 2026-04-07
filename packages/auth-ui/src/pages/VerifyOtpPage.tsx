import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button, Input, Label } from "@repo/ui";
import { Loader2 } from "lucide-react";
import { useVerifyOtp } from "../hooks/useVerifyOtp";

function maskEmail(raw: string): string {
  const email = raw.trim();
  const at = email.indexOf("@");
  if (at <= 0) return "****";
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (!local || !domain) return "****";
  const visibleLen = Math.min(6, Math.max(1, local.length - 1));
  return `${local.slice(0, visibleLen)}****@${domain}`;
}

export function VerifyOtpPage() {
  const [searchParams] = useSearchParams();
  const emailFromQuery = searchParams.get("email") || "";
  const [email] = useState(emailFromQuery);
  const [otp, setOtp] = useState("");
  const { verify, resend, isVerifying, isResending, error } = useVerifyOtp();

  const mode = searchParams.get("mode");
  const isForgotPasswordFlow = mode === "forgot";

  const canSubmit = useMemo(
    () => otp.trim().length === 6 && Boolean(email.trim()),
    [email, otp],
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
            <span className="text-lg font-bold">PM</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Verify OTP
          </h1>
        </div>

        <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          {email.trim() ? (
            <p>
              We&apos;ve sent a 6-digit code to{" "}
              <span className="font-medium text-foreground">
                {maskEmail(email)}
              </span>
              .
            </p>
          ) : (
            <p>
              Missing email in the URL. Go back and request OTP again.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="otp">OTP code</Label>
          <Input
            id="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          />
        </div>

        {error ? (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <Button
          className="w-full"
          disabled={!canSubmit || isVerifying}
          onClick={() => verify(email.trim(), otp.trim())}
        >
          {isVerifying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {isForgotPasswordFlow ? "Verify & set new password" : "Verify & continue"}
        </Button>

        <Button
          variant="outline"
          className="w-full"
          disabled={!email.trim() || isResending}
          onClick={() => resend(email.trim())}
        >
          {isResending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Resend OTP
        </Button>
      </div>
    </div>
  );
}

