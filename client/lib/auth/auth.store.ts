import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { AuthResponse, UserProfile } from "./auth.types";

interface AuthState {
  user: UserProfile | null;
  token: string | null;
  /** Gets a new token when it runs out, once */
  refreshToken: string | null;
  isAuthenticated: boolean;
  /** After signing in, and each time the session is renewed */
  setSession: (response: AuthResponse) => void;
  setUser: (user: UserProfile) => void;
  logout: () => void;
}

/** Only tells proxy.ts that someone is signed in. The server never reads it. */
const AUTH_COOKIE = "vwms_token";
const COOKIE_DAYS = 60;

const STORAGE_KEY = "vwms-auth-storage";

function rememberSession() {
  document.cookie = `${AUTH_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * COOKIE_DAYS}; samesite=lax`;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      setSession: ({ accessToken, refreshToken, ...user }) => {
        rememberSession();
        set({ user, token: accessToken, refreshToken, isAuthenticated: true });
      },
      setUser: (user) => {
        rememberSession();
        set({ user });
      },
      logout: () => {
        document.cookie = `${AUTH_COOKIE}=; path=/; max-age=0`;
        localStorage.removeItem(STORAGE_KEY);
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
    }
  )
);
