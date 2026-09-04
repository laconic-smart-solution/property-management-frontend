import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Button, Form, FormTextInput } from "@repo/ui";
import { Loader2 } from "lucide-react";
import { useAuthUiConfig } from "../context/AuthUiConfigContext";
import { useAuthJoinPath } from "../hooks/useAuthJoinPath";
import { useLogin } from "../hooks/useLogin";
import {
  loginFormSchema,
  type LoginFormValues,
} from "../schemas/login-form.schema";
import { useRouteOrganizationCode } from "../hooks/useRouteOrganizationCode";
import { orgScopedAuthSegment } from "../lib/auth-path";
import { resolvePostLoginRedirect } from "../lib/redirect";
import { useAuthStore } from "../store/auth.store";

export function LoginPage() {
  const join = useAuthJoinPath();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { allowSignUp } = useAuthUiConfig();
  const routeOrgCode = useRouteOrganizationCode();
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const returnUrl = searchParams.get("returnUrl");
  const { mutate, isPending, error, clearError } = useLogin();
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { identifier: "", password: "" },
  });

  useEffect(() => {
    if (!isHydrated || !isAuthenticated || !user || isPending) return;
    navigate(
      resolvePostLoginRedirect(user, returnUrl, { orgCode: routeOrgCode }),
      { replace: true },
    );
  }, [
    isHydrated,
    isAuthenticated,
    user,
    returnUrl,
    routeOrgCode,
    navigate,
    isPending,
  ]);

  const handleSubmit = form.handleSubmit((values) => {
    clearError();
    mutate(values);
  });

  if (!isHydrated || isAuthenticated || isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <img
            src="/hivic-emblem.png"
            alt="HIVIC"
            className="h-16 w-16 object-contain drop-shadow-md"
          />
          <img
            src="/hivic-wordmark.png"
            alt="HIVIC"
            className="h-8 w-auto object-contain dark:hidden"
          />
          <img
            src="/hivic-wordmark-dark.png"
            alt="HIVIC"
            className="hidden h-8 w-auto object-contain dark:block"
          />
          <p className="text-center text-sm text-muted-foreground">
            Sign in to continue to the admin console or tenant app.
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormTextInput
              form={form}
              name="identifier"
              label="Email or username"
              type="text"
              autoComplete="username"
              placeholder="you@company.com or jane.doe"
              required
            />
            <div className="space-y-2">
              <FormTextInput
                form={form}
                name="password"
                label="Password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                required
              />
              <div className="text-right">
                <Link
                  className="text-xs text-primary underline underline-offset-2"
                  to={join("/forgot-password")}
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            {error ? (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Sign in
            </Button>
            {allowSignUp ? (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                asChild
              >
                <Link to={join(orgScopedAuthSegment(routeOrgCode, "sign-up"))}>
                  Create account
                </Link>
              </Button>
            ) : null}
          </form>
        </Form>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Demo: use an email or username containing{" "}
          <span className="font-medium text-foreground">admin</span> for staff,
          or any other value for customer.
        </p>
      </div>
    </div>
  );
}
