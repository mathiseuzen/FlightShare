import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Spinner } from "../components/ui";
import type { Role } from "../api/types";
import { NotFound } from "../pages/NotFound";
import { useAuth } from "./AuthContext";

/**
 * Layout route that keeps a page for some roles (FR6).
 * Logged out: go to the login page and come back afterwards.
 * Wrong role: show the "not available" screen (S05). The server refuses the requests anyway.
 */
export function RequireRole({ roles }: { roles: Role[] }) {
  const { user, signedOut } = useAuth();
  const loc = useLocation();

  if (user === undefined) {
    return (
      <div className="page center">
        <Spinner label="Checking your session" />
      </div>
    );
  }
  // After an explicit log out, go to the landing page. Otherwise (session ended, or never logged in), go to login and come back.
  if (!user) {
    return signedOut ? <Navigate to="/" replace /> : <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  }
  if (!roles.includes(user.role)) return <NotFound denied />;
  return <Outlet />;
}
