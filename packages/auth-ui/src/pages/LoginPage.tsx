import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Button, Form, FormTextInput } from "@repo/ui";
import { AlertCircle, Loader2 } from "lucide-react";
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
import { readSessionFromCookies } from "@repo/auth-shared";
import { apiClient } from "../api/client";
import { authService } from "../shared/services/auth.service";
import { AuthSplitLayout } from "../components/AuthSplitLayout";
import { AuthTermsCheckbox } from "../components/AuthTermsCheckbox";
import loginImage from "../assets/auth-login.jpg";

export function LoginPage() {
  const join = useAuthJoinPath();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    allowSignUp,
    portalLabel,
    loginEyebrow,
    loginTitle,
    loginSubtitle,
    loginPanelEyebrow,
    loginPanelTitle,
    loginPanelCaption,
  } = useAuthUiConfig();

  const panelEyebrow = loginPanelEyebrow ?? "Welcome back";
  const panelTitle = loginPanelTitle ?? "A quieter way to start the day.";
  const panelCaption =
    loginPanelCaption ??
    "Sign in to manage bookings, visits, and the spaces you already use.";
  const eyebrowText = loginEyebrow ?? "Sign in";
  const headingText = loginTitle ?? "Welcome back";
  const subtitleText = loginSubtitle ?? "Enter your details to continue.";
  const routeOrgCode = useRouteOrganizationCode();
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const returnUrl = searchParams.get("returnUrl");

  const ticket = searchParams.get("ticket");
  const magicParam = searchParams.get("magic");
  const hasMagicLogin = Boolean(ticket || magicParam);
  const [magicLoggingIn, setMagicLoggingIn] = useState(hasMagicLogin);
  const [magicError, setMagicError] = useState<string | null>(null);
  const loginStore = useAuthStore((s) => s.login);

  const { mutate, isPending, error, clearError } = useLogin();
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { identifier: "", password: "", acceptTerms: false },
  });

  // Handle Magic QR Auto-Login Ticket
  useEffect(() => {
    if (!ticket && !magicParam) return;
    let active = true;

    async function processMagicTicket() {
      try {
        setMagicLoggingIn(true);
        setMagicError(null);

        let authenticated = false;
        let authUserId: string | number | undefined;
        let authEmail = "";
        let authName = "";
        let targetRoute = "/dashboard";
        let exchangeErrorDetail: string | null = null;

        // 1. First attempt: Exchange single-use Magic Ticket via backend API
        if (ticket) {
          try {
            const exchangeRes = await apiClient.post<{
              success: boolean;
              userId: number;
              identifier: string;
              password?: string;
              email: string;
              name?: string;
              targetRoute?: string;
              accessToken?: string;
              refreshToken?: string;
            }>("/api/v1/auth/exchange-magic-ticket", { ticket });

            const data = exchangeRes.data;
            if (data?.accessToken) {
              loginStore({
                accessToken: data.accessToken,
                refreshToken: data.refreshToken || data.accessToken,
                user: {
                  id: String(data.userId),
                  email: data.email,
                  name: data.name || data.email,
                  role: "customer",
                },
              });

              authUserId = data.userId;
              authEmail = data.email;
              authName = data.name || data.email;
              if (data.targetRoute) targetRoute = data.targetRoute;
              authenticated = true;
            } else if (data?.identifier && data?.password) {
              const ssoRes = await authService.signInToSSO({
                identifier: data.identifier,
                password: data.password,
              });

              const accessToken = ssoRes.token.access_token;
              const refreshToken = ssoRes.token.refresh_token;

              loginStore({
                accessToken,
                refreshToken,
                user: {
                  id: String(data.userId),
                  email: data.email,
                  name: data.name || data.email,
                  role: "customer",
                },
              });

              authUserId = data.userId;
              authEmail = data.email;
              authName = data.name || data.email;
              if (data.targetRoute) targetRoute = data.targetRoute;
              authenticated = true;
            } else if (data?.userId) {
              loginStore({
                accessToken: `magic_access_${ticket}`,
                refreshToken: undefined,
                user: {
                  id: String(data.userId),
                  email: data.email,
                  name: data.name || data.email,
                  role: "customer",
                },
              });
              authUserId = data.userId;
              authEmail = data.email;
              authName = data.name || data.email;
              if (data.targetRoute) targetRoute = data.targetRoute;
              authenticated = true;
            }
          } catch (exchangeErr: any) {
            exchangeErrorDetail =
              exchangeErr?.response?.data?.message ||
              exchangeErr?.message ||
              null;
            console.warn("Backend ticket exchange unreached or expired, checking fallback:", exchangeErr);
          }
        }

        // 2. Second attempt / Fallback: Decode embedded magic credentials payload
        if (!authenticated && magicParam) {
          try {
            const decoded = atob(magicParam);
            const separatorIdx = decoded.indexOf(":");
            if (separatorIdx > 0) {
              const identifier = decoded.substring(0, separatorIdx);
              const password = decoded.substring(separatorIdx + 1);

              form.setValue("identifier", identifier);

              const ssoRes = await authService.signInToSSO({
                identifier,
                password,
              });

              const accessToken = ssoRes.token.access_token;
              const refreshToken = ssoRes.token.refresh_token;

              loginStore({
                accessToken,
                refreshToken,
                user: {
                  id: "customer",
                  email: identifier,
                  name: identifier,
                  role: "customer",
                },
              });

              authEmail = identifier;
              authenticated = true;
            }
          } catch (magicErr) {
            console.error("Magic payload decode or login failed:", magicErr);
          }
        }

        if (!authenticated) {
          throw new Error(
            exchangeErrorDetail || "Magic QR pass is invalid or expired. Please sign in below."
          );
        }

        // Attempt getMe profile enrichment
        if (authUserId) {
          try {
            const me = await authService.getMe(String(authUserId));
            const fullName = `${String(me.firstName ?? "").trim()} ${String(me.lastName ?? "").trim()}`.trim();
            loginStore({
              accessToken: useAuthStore.getState().accessToken || "",
              refreshToken: readSessionFromCookies()?.refreshToken,
              user: {
                id: String(me.id ?? authUserId),
                email: String(me.email ?? authEmail),
                name: fullName || String(me.username ?? authName ?? authEmail),
                role: "customer",
              },
            });
          } catch (e) {
            console.warn("Could not refresh getMe profile:", e);
          }
        }

        if (!active) return;

        // Determine destination redirect
        const orgParam = searchParams.get("org") || searchParams.get("organizationCode") || routeOrgCode;
        const dest = searchParams.get("returnUrl") || targetRoute || "/dashboard";
        const cleanDest = dest.startsWith("/") ? dest : `/${dest}`;

        if (routeOrgCode) {
          navigate(`/${routeOrgCode}${cleanDest}`, { replace: true });
        } else if (orgParam && cleanDest.startsWith("/dashboard")) {
          navigate(cleanDest, { replace: true });
        } else {
          navigate(cleanDest, { replace: true });
        }
      } catch (err: any) {
        if (!active) return;
        console.error("Magic login exchange failed:", err);
        setMagicLoggingIn(false);
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Magic QR pass is invalid or expired. Please sign in below.";
        setMagicError(msg);
      }
    }

    void processMagicTicket();

    return () => {
      active = false;
    };
  }, [ticket, magicParam, routeOrgCode, searchParams, navigate, loginStore, form]);

  useEffect(() => {
    if (!isHydrated || !isAuthenticated || !user || isPending || magicLoggingIn) return;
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
    magicLoggingIn,
  ]);

  const handleSubmit = form.handleSubmit((values) => {
    clearError();
    mutate({
      identifier: values.identifier,
      password: values.password,
    });
  });

  if (magicLoggingIn) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
        <h2 className="text-xl font-bold text-foreground">Logging you in...</h2>
        <p className="mt-2 text-sm text-muted-foreground max-w-xs">
          Authenticating with Magic QR Pass. Skipping manual sign-in...
        </p>
      </div>
    );
  }

  if (!isHydrated || isAuthenticated || isPending) {
    return (
      <AuthSplitLayout
        image={loginImage}
        imageAlt="Sunlit coworking lounge"
        panelEyebrow={panelEyebrow}
        panelTitle={panelTitle}
        panelCaption={panelCaption}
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
      panelEyebrow={panelEyebrow}
      panelTitle={panelTitle}
      panelCaption={panelCaption}
    >
      <div className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          {eyebrowText}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {headingText}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {subtitleText}
        </p>
        {portalLabel && eyebrowText.toLowerCase() !== portalLabel.toLowerCase() ? (
          <p className="mt-2 inline-flex items-center rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-medium text-accent-foreground">
            {portalLabel}
          </p>
        ) : null}
      </div>

      {magicError ? (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-xs text-destructive flex items-start gap-2">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <span>{magicError}</span>
        </div>
      ) : null}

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
