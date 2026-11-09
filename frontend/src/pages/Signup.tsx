import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ApiError } from "../api/client";
import type { SignupBody } from "../api/endpoints";
import { homeFor, useAuth } from "../auth/AuthContext";
import { DatePicker } from "../components/DatePicker";
import { ErrorSummary, SelectField, TextField, type FormIssue } from "../components/forms";
import { Banner, Icon, Spinner } from "../components/ui";
import { todayInput } from "../lib/format";
import { useDocumentTitle } from "../lib/hooks";

const LICENCE_TYPES = ["LAPL", "PPL", "CPL", "ATPL"].map((v) => ({ value: v, label: v }));

type Role = "client" | "pilot";

/** S02: sign up as a client or a pilot. The licence fields appear only for a pilot. */
export function Signup() {
  const { user, signup } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Where to go after signing up as a client: the page the visitor was sent from (e.g. a search).
  const returnTo = (useLocation().state as { from?: string } | null)?.from;
  const [role, setRole] = useState<Role>(params.get("role") === "pilot" ? "pilot" : "client");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [licenceNumber, setLicenceNumber] = useState("");
  const [licenceType, setLicenceType] = useState("PPL");
  const [licenceExpiresAt, setLicenceExpiresAt] = useState("");
  const [issues, setIssues] = useState<FormIssue[]>([]);
  const [signal, setSignal] = useState(0);
  const [busy, setBusy] = useState(false);
  useDocumentTitle("Create an account");

  if (user && !busy) return <Navigate to={homeFor(user.role)} replace />;

  const issueFor = (id: string) => issues.find((i) => i.id === id)?.message ?? null;

  // Rules from "Form rules" in mockups.md and docs/api-reference.md.
  function validate(): FormIssue[] {
    const found: FormIssue[] = [];
    const n = name.trim();
    if (n.length < 2 || n.length > 80) found.push({ id: "su-name", message: "Enter your name." });
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) found.push({ id: "su-email", message: "Enter a valid email." });
    if (password.length < 8) found.push({ id: "su-password", message: "Use at least 8 characters." });
    if (role === "pilot") {
      if (!/^[A-Za-z0-9.\-/]{4,30}$/.test(licenceNumber.trim())) {
        found.push({ id: "su-licence", message: "Enter your licence number (4 to 30 letters, digits, . - /)." });
      }
      if (!licenceExpiresAt || licenceExpiresAt <= todayInput()) {
        found.push({ id: "su-expiry", message: "Enter an expiry date in the future." });
      }
    }
    return found;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found = validate();
    setIssues(found);
    setSignal((s) => s + 1);
    if (found.length > 0) return;

    const body: SignupBody = { role, name: name.trim(), email: email.trim(), password };
    if (role === "pilot") {
      body.licenceNumber = licenceNumber.trim();
      body.licenceType = licenceType;
      body.licenceExpiresAt = licenceExpiresAt;
    }
    setBusy(true);
    try {
      const u = await signup(body);
      navigate(returnTo && u.role === "client" ? returnTo : homeFor(u.role), { replace: true, state: { flash: role === "pilot" ? "Account created. Your licence is pending until it is verified." : "Account created. Welcome!" } });
    } catch (err) {
      const apiErr = err as ApiError;
      let issue: FormIssue;
      if (apiErr.code === "ALREADY_EXISTS") {
        // The server does not say whether the email or the licence is the duplicate: read its message.
        issue = /licen/i.test(apiErr.message)
          ? { id: "su-licence", message: "This licence number is already used." }
          : { id: "su-email", message: "This email is already used." };
      } else if (apiErr.code === "INVALID_INPUT") {
        issue = { id: "su-name", message: apiErr.message };
      } else {
        issue = { id: "su-name", message: apiErr.status === 0 ? "Cannot reach the server. Try again." : apiErr.message };
      }
      setIssues([issue]);
      setSignal((s) => s + 1);
      setBusy(false);
    }
  }

  return (
    <div className="page narrow auth-page">
      <form className="card auth-card stack" onSubmit={submit} noValidate>
        <div className="auth-head">
          <h1>Create an account</h1>
          <p className="muted">Fly as a passenger, or offer seats as a pilot.</p>
        </div>
        <ErrorSummary issues={issues} signal={signal} />

        <fieldset className="field">
          <legend>I am a</legend>
          <div className="choice-tiles">
            <label className="choice">
              <input type="radio" name="role" value="client" checked={role === "client"} onChange={() => setRole("client")} />
              <span className="choice-body">
                <Icon name="users" size={22} />
                <span>
                  <strong>Client</strong>
                  <span className="choice-hint">I want to fly</span>
                </span>
              </span>
            </label>
            <label className="choice">
              <input type="radio" name="role" value="pilot" checked={role === "pilot"} onChange={() => setRole("pilot")} />
              <span className="choice-body">
                <Icon name="plane" size={22} />
                <span>
                  <strong>Pilot</strong>
                  <span className="choice-hint">I offer seats</span>
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        <TextField id="su-name" label="Name" autoComplete="name" value={name} onChange={setName} error={issueFor("su-name")} maxLength={100} />
        <TextField id="su-email" label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} error={issueFor("su-email")} />
        <TextField
          id="su-password"
          label="Password (8 characters or more)"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          error={issueFor("su-password")}
        />

        {role === "pilot" && (
          <>
            <TextField
              id="su-licence"
              label="Licence number"
              value={licenceNumber}
              onChange={setLicenceNumber}
              error={issueFor("su-licence")}
              hint="An admin checks it. You can publish flights once it is verified."
              maxLength={30}
            />
            <SelectField id="su-type" label="Licence type" value={licenceType} onChange={setLicenceType} options={LICENCE_TYPES} />
            <DatePicker
              id="su-expiry"
              label="Licence expiry date"
              value={licenceExpiresAt}
              onChange={setLicenceExpiresAt}
              min={todayInput()}
              error={issueFor("su-expiry")}
            />
          </>
        )}

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy} aria-busy={busy}>
          {busy && <Spinner label="Creating your account" />} Create account
        </button>
        <Banner tone="info">We keep your data only as needed.</Banner>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
