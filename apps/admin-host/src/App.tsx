import {
  AuthHydrate,
  AuthQueryProvider,
  AuthUiConfigProvider,
} from "@repo/auth-ui";
import { AppRouter } from "@/app/router";
import {
  ModuleAuthorizationProvider,
  PermissionAuthorizationProvider,
} from "@/modules";

export function App() {
  return (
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
  );
}
