import {
  clearAuthCookies,
  dispatchAdminOrganizationSelectionChanged,
  readSessionFromCookies,
  writeAuthSession,
  type AuthSession,
  type AuthUser,
} from "@repo/auth-shared";
import { create } from "zustand";

export interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  hydrate: () => void;
  login: (session: AuthSession) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isHydrated: false,
  hydrate: () => {
    const session = readSessionFromCookies();
    if (session) {
      set({
        user: session.user,
        accessToken: session.accessToken,
        isAuthenticated: true,
        isHydrated: true,
      });
    } else {
      clearAuthCookies();
      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
        isHydrated: true,
      });
    }
  },
  login: (session) => {
    writeAuthSession(session);
    set({
      user: session.user,
      accessToken: session.accessToken,
      isAuthenticated: true,
      isHydrated: true,
    });
  },
  logout: () => {
    clearAuthCookies();
    dispatchAdminOrganizationSelectionChanged();
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isHydrated: true,
    });
  },
}));
