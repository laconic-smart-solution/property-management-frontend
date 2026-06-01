import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Button, Form, FormTextInput } from "@repo/ui";
import { ArrowLeft, Loader2 } from "lucide-react";
import {
  getAuthErrorMessage,
  useAuthResendOtpMutation,
} from "../shared/queries/auth.query";
import {
  forgotPasswordFormSchema,
  type ForgotPasswordFormValues,
} from "../schemas/forgot-password-form.schema";
import { useAuthJoinPath } from "../hooks/useAuthJoinPath";
import { useRouteOrganizationCode } from "../hooks/useRouteOrganizationCode";
import { orgScopedAuthSegment } from "../lib/auth-path";

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const join = useAuthJoinPath();
  const routeOrgCode = useRouteOrganizationCode();
  const [error, setError] = useState<string | null>(null);
  const resendMutation = useAuthResendOtpMutation();
  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      await resendMutation.mutateAsync(values.email.trim());
      navigate(
        `${join(orgScopedAuthSegment(routeOrgCode, "verify-otp"))}?mode=forgot&email=${encodeURIComponent(values.email.trim())}`,
      );
    } catch (err: unknown) {
      setError(
        getAuthErrorMessage(err, "Unable to send OTP. Please try again."),
      );
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 space-y-2 text-center">
          <h1 className="text-xl font-semibold text-foreground">
            Reset password
          </h1>
          <p className="text-sm text-muted-foreground">
            Enter your email and we will send an OTP code.
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-4">
            <FormTextInput
              form={form}
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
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
              disabled={resendMutation.isPending}
            >
              {resendMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Send OTP
            </Button>
            <Button variant="outline" className="w-full gap-2" asChild>
              <Link to={join(orgScopedAuthSegment(routeOrgCode, "login"))}>
                <ArrowLeft className="h-4 w-4" />
                Back to sign in
              </Link>
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
}
