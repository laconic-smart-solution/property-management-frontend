import {
  AuthHydrate,
  AuthQueryProvider,
  AuthUiConfigProvider,
} from "@repo/auth-ui";
import { AppThemeProvider, ErrorBoundary, Toaster } from "@repo/ui";
import { AppRouter } from "@/app/router";
import { AdminOrgSessionSync } from "@/auth/AdminOrgSessionSync";
import { AppErrorFallback } from "@/components/shell/AppErrorFallback";
import {
  ModuleAuthorizationProvider,
  PermissionAuthorizationProvider,
} from "@/modules";

export function App() {
  return (
    <AppThemeProvider storageKey="admin-host-theme">
      <ErrorBoundary
        fallback={(error, reset) => (
          <AppErrorFallback error={error} onRetry={reset} />
        )}
      >
        <PermissionAuthorizationProvider>
          <ModuleAuthorizationProvider>
            <AuthUiConfigProvider
              value={{
                allowSignUp: false,
                layoutVariant: "full-image",
                showBackToHome: false,
                portalLabel: "Admin Portal",
                loginEyebrow: "Admin Portal",
                loginTitle: "Sign in to Admin Portal",
                loginSubtitle:
                  "Enter your staff credentials to access your organization workspace.",
                loginPanelEyebrow: "Property Operations",
                loginPanelTitle: "Command every property from one workspace.",
                loginPanelCaption:
                  "Manage properties, bookings, contracts, maintenance, and billing across all your organizations.",
              }}
            >
              <AuthQueryProvider>
                <AuthHydrate />
                <AdminOrgSessionSync />
                <AppRouter />
                <Toaster />
              </AuthQueryProvider>
            </AuthUiConfigProvider>
          </ModuleAuthorizationProvider>
        </PermissionAuthorizationProvider>
      </ErrorBoundary>
    </AppThemeProvider>
  );
}
