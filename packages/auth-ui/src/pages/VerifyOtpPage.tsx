import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Button, Form, FormOTPInput } from "@repo/ui";
import { Loader2 } from "lucide-react";
import { useVerifyOtp } from "../hooks/useVerifyOtp";
import {
  verifyOtpFormSchema,
  type VerifyOtpFormValues,
} from "../schemas/verify-otp-form.schema";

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
  const email = searchParams.get("email") || "";
  const { verify, resend, isVerifying, isResending, error } = useVerifyOtp();
  const form = useForm<VerifyOtpFormValues>({
    resolver: zodResolver(verifyOtpFormSchema),
    defaultValues: { otp: "" },
  });

  const mode = searchParams.get("mode");
  const isForgotPasswordFlow = mode === "forgot";

  const canSubmit = useMemo(() => Boolean(email.trim()), [email]);
  const onSubmit = form.handleSubmit((values) =>
    verify(email.trim(), values.otp.trim()),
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
            <p>Missing email in the URL. Go back and request OTP again.</p>
          )}
        </div>

        <Form {...form}>
          <form
            onSubmit={onSubmit}
            className="space-y-4 flex flex-col justify-center items-center"
          >
            <FormOTPInput
              form={form}
              name="otp"
              label="OTP code"
              maxLength={6}
              required
            />

            {error ? (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}

            <Button
              className="w-full"
              type="submit"
              disabled={!canSubmit || isVerifying}
            >
              {isVerifying ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              {isForgotPasswordFlow
                ? "Verify & set new password"
                : "Verify & continue"}
            </Button>

            <Button
              variant="outline"
              className="w-full"
              type="button"
              disabled={!email.trim() || isResending}
              onClick={() => resend(email.trim())}
            >
              {isResending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Resend OTP
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
}
