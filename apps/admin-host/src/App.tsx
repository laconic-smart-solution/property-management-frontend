import {
  AuthHydrate,
  AuthQueryProvider,
  AuthUiConfigProvider,
} from "@repo/auth-ui";
import { AppRouter } from "@/app/router";
import { ModuleAuthorizationProvider } from "@/modules";

export function App() {
  return (
    <ModuleAuthorizationProvider>
      <AuthUiConfigProvider value={{ allowSignUp: false }}>
        <AuthQueryProvider>
          <AuthHydrate />
          <AppRouter />
        </AuthQueryProvider>
      </AuthUiConfigProvider>
    </ModuleAuthorizationProvider>
  );
}
