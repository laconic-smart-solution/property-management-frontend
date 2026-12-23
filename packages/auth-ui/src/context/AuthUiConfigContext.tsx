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
  /** Visual layout: 50/50 split (customer default) or full-bleed background image with floating card (admin). */
  layoutVariant: "split" | "full-image";
  /** Show the "Back to home" link above the auth form. Set false on admin-host where `/` requires sign-in. */
  showBackToHome: boolean;
  /** Optional portal badge label (e.g. "Admin Portal"). */
  portalLabel?: string;
  /** Optional overrides for LoginPage copy. */
  loginEyebrow?: string;
  loginTitle?: string;
  loginSubtitle?: string;
  loginPanelEyebrow?: string;
  loginPanelTitle?: string;
  loginPanelCaption?: string;
};

const defaultConfig: AuthUiConfig = {
  allowSignUp: true,
  authRoutePrefix: "",
  homeHref: "/",
  termsHref: "/terms",
  privacyHref: "/privacy",
  layoutVariant: "split",
  showBackToHome: true,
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
