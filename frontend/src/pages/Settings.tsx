import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toApiError } from "../api/client";
import { api } from "../api/endpoints";
import { homeFor, useAuth } from "../auth/AuthContext";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { SelectField, TextField } from "../components/forms";
import { BackLink, Banner, Notice } from "../components/ui";
import { useDocumentTitle } from "../lib/hooks";

const CURRENCIES = [
  { value: "EUR", label: "EUR - Euro" },
  { value: "USD", label: "USD - US dollar" },
  { value: "GBP", label: "GBP - Pound sterling" },
  { value: "CHF", label: "CHF - Swiss franc" },
  { value: "KRW", label: "KRW - Korean won" },
];

const CURRENCY_KEY = "flightshare-currency";

function savedCurrency(): string {
  try {
    return localStorage.getItem(CURRENCY_KEY) ?? "EUR";
  } catch {
    return "EUR";
  }
}

/** S04: display currency, account details and account deletion (NFR7). */
export function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [currency, setCurrency] = useState(savedCurrency);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  useDocumentTitle("Settings");

  if (!user) return null;

  async function changeCurrency(value: string) {
    setCurrency(value);
    setSaved(false);
    setError(null);
    try {
      await api.saveSettings(value);
      try {
        localStorage.setItem(CURRENCY_KEY, value);
      } catch {
        /* the choice is kept on the server anyway */
      }
      setSaved(true);
    } catch (e) {
      setError(toApiError(e).message);
    }
  }

  async function deleteAccount() {
    if (!password) {
      setDeleteError("Enter your password.");
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deleteAccount(password);
      await logout();
      navigate("/", { replace: true });
    } catch (e) {
      const err = toApiError(e);
      setDeleteError(
        err.code === "BAD_CREDENTIALS"
          ? "The password is wrong."
          : err.code === "HAS_ACTIVE_ITEMS"
            ? "Cancel your future bookings or flights first."
            : err.message,
      );
      setDeleting(false);
    }
  }

  return (
    <div className="page narrow stack">
      <BackLink to={homeFor(user.role)}>Back</BackLink>
      <h1>Settings</h1>
      {saved && <Notice>Currency saved.</Notice>}
      {error && <Banner tone="danger" role="alert">{error}</Banner>}

      <section className="card stack" aria-labelledby="currency-h">
        <h2 id="currency-h">Currency</h2>
        <SelectField
          id="currency"
          label="Display currency"
          value={currency}
          onChange={changeCurrency}
          options={CURRENCIES}
          hint="Each flight keeps the currency it was published in. Prices are not converted yet."
        />
      </section>

      <section className="card stack" aria-labelledby="account-h">
        <h2 id="account-h">Account</h2>
        <dl className="kv">
          <div>
            <dt>Name</dt>
            <dd>{user.name}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Role</dt>
            <dd>{user.role === "pilot" ? "Pilot" : "Client"}</dd>
          </div>
        </dl>
      </section>

      <section className="card stack" aria-labelledby="delete-h">
        <h2 id="delete-h">Delete my account</h2>
        <p>Removes your personal data. A future booking or flight must be cancelled first.</p>
        <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>
          Delete account
        </button>
      </section>

      <ConfirmDialog
        open={confirming}
        title="Delete your account?"
        confirmLabel="Delete my account"
        cancelLabel="Keep my account"
        danger
        busy={deleting}
        onConfirm={deleteAccount}
        onCancel={() => {
          setConfirming(false);
          setPassword("");
          setDeleteError(null);
        }}
      >
        <p>Your personal data is removed and you cannot undo this. Enter your password to confirm.</p>
        <TextField id="delete-password" label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword} error={deleteError} />
      </ConfirmDialog>
    </div>
  );
}
