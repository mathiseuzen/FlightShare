import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { homeFor, useAuth } from "../auth/AuthContext";
import { ErrorSummary, TextField, type FormIssue } from "../components/forms";
import { Banner, Spinner } from "../components/ui";
import { useDocumentTitle } from "../lib/hooks";

interface LocationState {
  from?: string;
}

const DEMO = [
  { label: "Client", email: "client@flightshare.test" },
  { label: "Pilot", email: "pilot@flightshare.test" },
  { label: "Admin", email: "admin@flightshare.test" },
];

/** S03: one login page for all roles. The error never says which field is wrong. */
export function Login() {
  const { user, login, sessionExpired } = useAuth();
  const navigate = useNavigate();
  const state = (useLocation().state ?? {}) as LocationState;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [issues, setIssues] = useState<FormIssue[]>([]);
  const [signal, setSignal] = useState(0);
  const [busy, setBusy] = useState(false);
  useDocumentTitle("Log in");

  // Already logged in: go back to the page asked for if the role may open it, else to the home page.
  if (user && !busy) return <Navigate to={state.from && user.role === "client" ? state.from : homeFor(user.role)} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found: FormIssue[] = [];
    if (!email.trim()) found.push({ id: "login-email", message: "Enter your email." });
    if (!password) found.push({ id: "login-password", message: "Enter your password." });
    if (found.length > 0) {
      setIssues(found);
      setSignal((s) => s + 1);
      return;
    }
    setBusy(true);
    try {
      const u = await login(email.trim(), password);
      // Back to the page the user wanted, if their role may open it; otherwise their home page.
      navigate(state.from && u.role === "client" ? state.from : homeFor(u.role), { replace: true });
    } catch (err) {
      const e2 = err as ApiError;
      const message =
        e2.code === "BAD_CREDENTIALS" ? "Email or password is wrong." : e2.status === 0 ? "Cannot reach the server. Try again." : e2.message;
      setIssues([{ id: "login-email", message }]);
      setSignal((s) => s + 1);
      setBusy(false);
    }
  }

  return (
    <div className="page narrow auth-page">
      <form className="card auth-card stack" onSubmit={submit} noValidate>
        <div className="auth-head">
          <h1>Log in</h1>
          <p className="muted">Welcome back. One login for clients, pilots and admins.</p>
        </div>
        {sessionExpired && <Banner tone="warning" role="alert">Your session ended. Log in again to continue.</Banner>}
        {state.from && <Banner tone="info">Log in to continue. You will come back to the page you were on.</Banner>}
        <ErrorSummary issues={issues} signal={signal} />
        <TextField id="login-email" label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} />
        <TextField id="login-password" label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword} />
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy} aria-busy={busy}>
          {busy && <Spinner label="Logging in" />} Log in
        </button>
        <p className="auth-switch">
          New to FlightShare? <Link to="/signup" state={state.from ? { from: state.from } : undefined}>Create an account</Link>
        </p>

        {import.meta.env.DEV && (
          <details className="demo-accounts">
            <summary>Demo accounts (development only)</summary>
            <p className="hint">Password: password123</p>
            <div className="row wrap">
              {DEMO.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setEmail(d.email);
                    setPassword("password123");
                  }}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </details>
        )}
      </form>
    </div>
  );
}
