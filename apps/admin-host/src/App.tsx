import {
  AuthHydrate,
  AuthQueryProvider,
  AuthUiConfigProvider,
} from "@repo/auth-ui";
import { ErrorBoundary } from "@repo/ui";
import { AppRouter } from "@/app/router";
import { AppErrorFallback } from "@/components/shell/AppErrorFallback";
import {
  ModuleAuthorizationProvider,
  PermissionAuthorizationProvider,
} from "@/modules";

export function App() {
  return (
    <ErrorBoundary
      fallback={(error, reset) => (
        <AppErrorFallback error={error} onRetry={reset} />
      )}
    >
      <PermissionAuthorizationProvider>
        <ModuleAuthorizationProvider>
          <AuthUiConfigProvider value={{ allowSignUp: false }}>
            <AuthQueryProvider>
              <AuthHydrate />
              <AppRouter />
            </AuthQueryProvider>
          </AuthUiConfigProvider>
        </ModuleAuthorizationProvider>
      </PermissionAuthorizationProvider>
    </ErrorBoundary>
  );
}
