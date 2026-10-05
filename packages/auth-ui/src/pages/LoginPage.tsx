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
import { resolvePostLoginRedirect, applyAuthRedirect } from "../lib/redirect";
import { useAuthStore } from "../store/auth.store";
import { AuthSplitLayout } from "../components/AuthSplitLayout";
import { AuthTermsCheckbox } from "../components/AuthTermsCheckbox";
import loginImage from "../assets/auth-login.jpg";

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
    defaultValues: { identifier: "", password: "", acceptTerms: false },
  });

  useEffect(() => {
    if (!isHydrated || !isAuthenticated || !user || isPending) return;
    applyAuthRedirect(
      resolvePostLoginRedirect(user, returnUrl, { orgCode: routeOrgCode }),
      navigate,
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
    mutate({
      identifier: values.identifier,
      password: values.password,
    });
  });

  if (!isHydrated || isAuthenticated || isPending) {
    return (
      <AuthSplitLayout
        image={loginImage}
        imageAlt="Sunlit coworking lounge"
        panelEyebrow="Welcome back"
        panelTitle="A quieter way to start the day."
        panelCaption="Sign in to manage bookings, visits, and the spaces you already use."
      >
        <div className="flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout
      image={loginImage}
      imageAlt="Sunlit coworking lounge"
      panelEyebrow="Welcome back"
      panelTitle="A quieter way to start the day."
      panelCaption="Sign in to manage bookings, visits, and the spaces you already use."
    >
      <div className="mb-8">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Sign in
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter your details to continue.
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

          <AuthTermsCheckbox form={form} name="acceptTerms" />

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
            <Button type="button" variant="outline" className="w-full" asChild>
              <Link to={join(orgScopedAuthSegment(routeOrgCode, "sign-up"))}>
                Create account
              </Link>
            </Button>
          ) : null}
        </form>
      </Form>
    </AuthSplitLayout>
  );
}
