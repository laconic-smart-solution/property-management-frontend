import { AuthHydrate, AuthQueryProvider } from "@repo/auth-ui";
import { AppRouter } from "@/app/router";
import { ModuleAuthorizationProvider } from "@/modules";

export function App() {
  return (
    <ModuleAuthorizationProvider>
      <AuthQueryProvider>
        <AuthHydrate />
        <AppRouter />
      </AuthQueryProvider>
    </ModuleAuthorizationProvider>
  );
}
