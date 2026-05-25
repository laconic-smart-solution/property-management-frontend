import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button, Form, FormTextInput } from "@repo/ui";
import { Loader2 } from "lucide-react";
import { useAuthJoinPath } from "../hooks/useAuthJoinPath";
import { useResetPassword } from "../hooks/useResetPassword";
import {
  resetPasswordFormSchema,
  type ResetPasswordFormValues,
} from "../schemas/reset-password-form.schema";
import { useRouteOrganizationCode } from "../hooks/useRouteOrganizationCode";
import { orgScopedAuthSegment } from "../lib/auth-path";

export function ResetPasswordPage() {
  const join = useAuthJoinPath();
  const routeOrgCode = useRouteOrganizationCode();
  const { email, accessToken, submit, isPending } = useResetPassword();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      await submit(values.newPassword);
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? e.message
          : "Password reset failed. Please try again.",
      );
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
            <span className="text-lg font-bold">PM</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Reset password
          </h1>
          <p className="text-center text-sm text-muted-foreground">
            {email
              ? `Set a new password for ${email}`
              : "Set your new password"}
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-4">
            <FormTextInput
              form={form}
              name="newPassword"
              label="New password"
              type="password"
              required
            />
            <FormTextInput
              form={form}
              name="confirmPassword"
              label="Confirm password"
              type="password"
              required
            />

            {!accessToken ? (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                Missing reset token. Please verify OTP again.
              </p>
            ) : null}

            {error ? (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}

            <Button
              className="w-full"
              type="submit"
              disabled={!accessToken || isPending}
            >
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Save new password
            </Button>
          </form>
        </Form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Back to{" "}
          <Link
            className="text-primary underline underline-offset-2"
            to={join(orgScopedAuthSegment(routeOrgCode, "login"))}
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
