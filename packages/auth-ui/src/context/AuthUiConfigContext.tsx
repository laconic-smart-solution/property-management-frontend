import { createContext, useContext, type ReactNode } from "react";

export type AuthUiConfig = {
  /** When false, hide sign-up CTA; host should use routes without `/sign-up`. Default true (e.g. customer app). */
  allowSignUp: boolean;
  /**
   * Prefix for auth routes when the host nests them (e.g. customer portal `/:orgCode/login`).
   * Use `""` for flat `/login`, or `"/my-org"` so links resolve to `/my-org/login`.
   */
  authRoutePrefix: string;
  homeHref: string;
  termsHref: string;
  privacyHref: string;
};

const defaultConfig: AuthUiConfig = {
  allowSignUp: true,
  authRoutePrefix: "",
  homeHref: "/",
  termsHref: "/terms",
  privacyHref: "/privacy",
};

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
