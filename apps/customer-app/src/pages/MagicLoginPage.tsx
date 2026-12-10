import { useEffect, useState } from "react";
import { useNavigate, useSearchParams, useParams, Link } from "react-router-dom";
import { Loader2, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import { apiClient, authService, useAuthStore } from "@repo/auth-ui";
import { Button } from "@repo/ui";

interface ExchangeResponse {
  success: boolean;
  userId: number;
  identifier: string;
  password?: string;
  email: string;
  name?: string;
  targetRoute?: string;
  accessToken?: string;
  refreshToken?: string;
}

export function MagicLoginPage() {
  const [searchParams] = useSearchParams();
  const { organizationCode } = useParams<{ organizationCode?: string }>();
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);

  const [status, setStatus] = useState<"IDLE" | "PROCESSING" | "SUCCESS" | "ERROR">("PROCESSING");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>("");

  const ticket = searchParams.get("ticket");

  useEffect(() => {
    if (!ticket) {
      setStatus("ERROR");
      setErrorMessage("No login ticket provided in the QR code link. Please scan again or use username & password.");
      return;
    }

    let isMounted = true;

    async function handleMagicLogin() {
      try {
        // 1. Exchange ticket with backend
        const exchangeRes = await apiClient.post<ExchangeResponse>(
          "/api/v1/auth/exchange-magic-ticket",
          { ticket }
        );

        const data = exchangeRes.data;
        if (!data || !data.identifier) {
          throw new Error("Invalid exchange response received.");
        }

        if (!isMounted) return;
        setCustomerName(data.name || data.identifier);

        // 2. Perform authentic sign-in using returned JWT or SSO credentials
        if (data.accessToken) {
          login({
            accessToken: data.accessToken,
            refreshToken: data.refreshToken || data.accessToken,
            user: {
              id: String(data.userId),
              email: data.email,
              name: data.name || data.email,
              role: "customer",
            },
          });
        } else if (data.password) {
          const ssoRes = await authService.signInToSSO({
            identifier: data.identifier,
            password: data.password,
          });

          const accessToken = ssoRes.token.access_token;
          const refreshToken = ssoRes.token.refresh_token;

          login({
            accessToken,
            refreshToken,
            user: {
              id: String(data.userId),
              email: data.email,
              name: data.name || data.email,
              role: "customer",
            },
          });

          try {
            const me = await authService.getMe(String(data.userId));
            const fullName = `${String(me.firstName ?? "").trim()} ${String(me.lastName ?? "").trim()}`.trim();
            login({
              accessToken,
              refreshToken,
              user: {
                id: String(me.id ?? data.userId),
                email: String(me.email ?? data.email),
                name: fullName || String(me.username ?? data.email),
                role: "customer",
              },
            });
          } catch (e) {
            console.warn("Could not refresh getMe profile:", e);
          }
        } else {
          // Fallback session when password is blank (existing user with temporary ticket)
          login({
            accessToken: `magic_access_${ticket}`,
            refreshToken: undefined,
            user: {
              id: String(data.userId),
              email: data.email,
              name: data.name || data.email,
              role: "customer",
            },
          });
        }

        if (!isMounted) return;
        setStatus("SUCCESS");

        // 3. Smooth transition to destination route
        setTimeout(() => {
          const prefix = organizationCode ? `/${organizationCode}` : "";
          const queryReturnUrl = searchParams.get("returnUrl");
          const destination = queryReturnUrl || data.targetRoute || "/invoices";
          const target = destination.startsWith("/") ? destination : `/${destination}`;
          const finalUrl = `${prefix}${target}`;
          navigate(finalUrl, { replace: true });
        }, 1200);

      } catch (err: any) {
        if (!isMounted) return;
        console.error("Magic login failed:", err);
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "This QR code magic login ticket is invalid or has expired. Please log in with your credentials.";
        setStatus("ERROR");
        setErrorMessage(msg);
      }
    }

    handleMagicLogin();

    return () => {
      isMounted = false;
    };
  }, [ticket, organizationCode, login, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-xl shadow-black/5 text-center">
        {status === "PROCESSING" && (
          <div className="py-6">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent text-primary">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Logging you in...</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Verifying your one-time magic QR pass. Please wait a moment.
            </p>
          </div>
        )}

        {status === "SUCCESS" && (
          <div className="py-6">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent text-primary animate-in zoom-in-75 duration-300">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Welcome, {customerName}!</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Authentication verified successfully. Redirecting you to your portal...
            </p>
            <div className="mt-6 flex justify-center">
              <div className="h-1.5 w-32 overflow-hidden rounded-full bg-accent">
                <div className="h-full w-full animate-pulse bg-primary" />
              </div>
            </div>
          </div>
        )}

        {status === "ERROR" && (
          <div className="py-4">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertCircle className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Unable to Auto-Login</h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              {errorMessage}
            </p>
            <div className="mt-6 pt-4 border-t border-border flex flex-col gap-2">
              <Button
                variant="default"
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                onClick={() => {
                  const loginPath = organizationCode ? `/${organizationCode}/login` : "/login";
                  navigate(loginPath);
                }}
              >
                Sign In with Username & Password
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
