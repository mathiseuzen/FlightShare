import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { onSessionExpired } from "../api/client";
import { api, type SignupBody } from "../api/endpoints";
import type { Role, SessionUser } from "../api/types";

interface AuthValue {
  /** `undefined` while the first check runs, `null` when logged out. */
  user: SessionUser | null | undefined;
  /** True after a route answered 401 while the user was logged in (the login page says so). */
  sessionExpired: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  signup: (body: SignupBody) => Promise<SessionUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);
  const [sessionExpired, setSessionExpired] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setUser(await api.me());
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(
    () =>
      onSessionExpired(() => {
        setUser((u) => {
          if (u) setSessionExpired(true);
          return null;
        });
      }),
    [],
  );

  const value = useMemo<AuthValue>(
    () => ({
      user,
      sessionExpired,
      login: async (email, password) => {
        const u = await api.login(email, password);
        setSessionExpired(false);
        setUser(u);
        return u;
      },
      signup: async (body) => {
        const u = await api.signup(body);
        setSessionExpired(false);
        setUser(u);
        return u;
      },
      logout: async () => {
        try {
          await api.logout();
        } finally {
          setUser(null);
          setSessionExpired(false);
        }
      },
      refresh,
    }),
    [user, sessionExpired, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

/** The page each role lands on after login (screens.md, section 1). */
export function homeFor(role: Role): string {
  switch (role) {
    case "client":
      return "/";
    case "pilot":
      return "/pilot/aircraft";
    case "admin":
      return "/admin/licences";
  }
}
