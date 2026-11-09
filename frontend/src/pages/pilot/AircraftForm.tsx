import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import { ErrorSummary, TextField, type FormIssue } from "../../components/forms";
import { BackButton, PageHeader, Spinner } from "../../components/ui";
import { useDocumentTitle } from "../../lib/hooks";

/** S22: add an aircraft (FR2). The fuel consumption sets the suggested price (FR4). */
export function AircraftForm() {
  const navigate = useNavigate();
  const [model, setModel] = useState("");
  const [registration, setRegistration] = useState("");
  const [speed, setSpeed] = useState("");
  const [burn, setBurn] = useState("");
  const [issues, setIssues] = useState<FormIssue[]>([]);
  const [signal, setSignal] = useState(0);
  const [busy, setBusy] = useState(false);
  useDocumentTitle("Add an aircraft");

  const issueFor = (id: string) => issues.find((i) => i.id === id)?.message ?? null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found: FormIssue[] = [];
    const reg = registration.trim().toUpperCase();
    const s = Number(speed);
    const b = Number(burn.replace(",", "."));
    if (model.trim().length < 1 || model.trim().length > 60) found.push({ id: "ac-model", message: "Enter the model (up to 60 characters)." });
    if (!/^[A-Z0-9]+(-[A-Z0-9]+)?$/.test(reg) || reg.length > 10) found.push({ id: "ac-reg", message: "Check the registration." });
    if (!Number.isInteger(s) || s < 80 || s > 800) found.push({ id: "ac-speed", message: "Enter a speed between 80 and 800 km/h." });
    if (!(b >= 5 && b <= 400)) found.push({ id: "ac-burn", message: "Enter a value in litres per hour, between 5 and 400." });
    setIssues(found);
    setSignal((n) => n + 1);
    if (found.length > 0) return;

    setBusy(true);
    try {
      await api.createAircraft({ model: model.trim(), registration: reg, cruiseSpeedKmh: s, fuelBurnLitresPerHour: b });
      navigate("/pilot/aircraft", { replace: true, state: { flash: "Aircraft saved." } });
    } catch (err) {
      const apiErr = toApiError(err);
      setIssues([{ id: "ac-model", message: apiErr.status === 0 ? "Cannot reach the server. Try again." : apiErr.message }]);
      setSignal((n) => n + 1);
      setBusy(false);
    }
  }

  return (
    <div className="page narrow">
      <BackButton />
      <PageHeader title="Add an aircraft" subtitle="You need one before you publish a flight." />
      <form className="card stack" onSubmit={submit} noValidate aria-label="Aircraft">
        <ErrorSummary issues={issues} signal={signal} />
        <TextField id="ac-model" label="Model" value={model} onChange={setModel} maxLength={60} error={issueFor("ac-model")} />
        <TextField
          id="ac-reg"
          label="Registration (for example F-GXYZ)"
          value={registration}
          onChange={setRegistration}
          maxLength={10}
          error={issueFor("ac-reg")}
        />
        <TextField
          id="ac-speed"
          label="Cruise speed"
          type="number"
          inputMode="numeric"
          suffix="km/h"
          value={speed}
          onChange={setSpeed}
          error={issueFor("ac-speed")}
          hint="Used to estimate the flight time."
        />
        <TextField
          id="ac-burn"
          label="Fuel consumption"
          type="number"
          inputMode="decimal"
          step="any"
          suffix="L/h"
          value={burn}
          onChange={setBurn}
          error={issueFor("ac-burn")}
          hint="This value sets the suggested price, so please enter it with care."
        />
        <div className="form-actions">
          <Link to="/pilot/aircraft" className="btn btn-ghost">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={busy} aria-busy={busy}>
            {busy && <Spinner label="Saving" />} Save aircraft
          </button>
        </div>
      </form>
    </div>
  );
}
