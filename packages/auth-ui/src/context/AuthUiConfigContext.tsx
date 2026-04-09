import { createContext, useContext, type ReactNode } from "react";

export type AuthUiConfig = {
  /** When false, hide sign-up CTA; host should use routes without `/sign-up`. Default true (e.g. customer app). */
  allowSignUp: boolean;
};

const defaultConfig: AuthUiConfig = { allowSignUp: true };

const AuthUiConfigContext = createContext<AuthUiConfig>(defaultConfig);

export function AuthUiConfigProvider({
  value,
  children,
}: {
  value?: Partial<AuthUiConfig>;
  children: ReactNode;
}) {
  return (
    <AuthUiConfigContext.Provider value={{ ...defaultConfig, ...value }}>
      {children}
    </AuthUiConfigContext.Provider>
  );
}

export function useAuthUiConfig(): AuthUiConfig {
  return useContext(AuthUiConfigContext);
}
