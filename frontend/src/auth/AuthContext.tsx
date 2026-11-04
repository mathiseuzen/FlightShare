import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { onSessionExpired } from "../api/client";
import { api, type SignupBody } from "../api/endpoints";
import type { Role, SessionUser } from "../api/types";

interface AuthValue {
  /** `undefined` while the first check runs, `null` when logged out. */
  user: SessionUser | null | undefined;
  /** True after a route answered 401 while the user was logged in (the login page says so). */
  sessionExpired: boolean;
  /** True after an explicit log out: protected pages then send the visitor to the landing page, not to the login page. */
  signedOut: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  signup: (body: SignupBody) => Promise<SessionUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [signedOut, setSignedOut] = useState(false);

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
      signedOut,
      login: async (email, password) => {
        const u = await api.login(email, password);
        setSessionExpired(false);
        setSignedOut(false);
        setUser(u);
        return u;
      },
      signup: async (body) => {
        const u = await api.signup(body);
        setSessionExpired(false);
        setSignedOut(false);
        setUser(u);
        return u;
      },
      logout: async () => {
        try {
          await api.logout();
        } finally {
          setSignedOut(true);
          setUser(null);
          setSessionExpired(false);
        }
      },
      refresh,
    }),
    [user, sessionExpired, signedOut, refresh],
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
      return "/search";
    case "pilot":
      return "/pilot/aircraft";
    case "admin":
      return "/admin/licences";
  }
}
