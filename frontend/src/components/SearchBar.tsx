import { useState, type FormEvent } from "react";
import { ApiError } from "../api/client";
import { api } from "../api/endpoints";
import { LocationError, getPosition, locationWasDenied } from "../lib/geo";
import { todayInput } from "../lib/format";
import { AirportField, airportFromAirport, airportFromCode, emptyAirport, type AirportValue } from "./AirportField";
import { ErrorSummary, TextField, type FormIssue } from "./forms";
import { Icon } from "./ui";

export interface SearchValues {
  from: AirportValue;
  to: AirportValue;
  /** YYYY-MM-DD, empty means any date. */
  date: string;
  passengers: string;
  nearby: boolean;
}

export const emptySearch: SearchValues = { from: emptyAirport, to: emptyAirport, date: "", passengers: "1", nearby: false };

/** Search values to URL parameters of the results page (S11). */
export function searchToParams(v: SearchValues): URLSearchParams {
  const p = new URLSearchParams();
  if (v.from.code) p.set("from", v.from.code);
  p.set("to", v.to.code);
  if (v.date) p.set("date", v.date);
  p.set("passengers", v.passengers || "1");
  if (v.nearby && v.from.code) p.set("nearby", "1");
  return p;
}

export function paramsToSearch(p: URLSearchParams): SearchValues {
  return {
    from: airportFromCode(p.get("from") ?? ""),
    to: airportFromCode(p.get("to") ?? ""),
    date: p.get("date") ?? "",
    passengers: p.get("passengers") ?? "1",
    nearby: p.get("nearby") === "1",
  };
}

interface SearchBarProps {
  initial?: SearchValues;
  onSubmit: (v: SearchValues) => void;
  /** Logged-out visitors (S01) can fill the bar, but suggestions and location need a login. */
  loggedIn: boolean;
  /** Show the "include nearby airports" option (S10). */
  showNearby?: boolean;
  /** Called when a popular route chip is used, so S10 can fill the bar. */
  fillSignal?: SearchValues | null;
}

export const NEARBY_RADIUS_KM = 100;

/** Four fields and a button. Stacks into one column on a phone (S01, S10). */
export function SearchBar({ initial = emptySearch, onSubmit, loggedIn, showNearby, fillSignal }: SearchBarProps) {
  const [values, setValues] = useState<SearchValues>(initial);
  const [issues, setIssues] = useState<FormIssue[]>([]);
  const [signal, setSignal] = useState(0);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);
  const [denied, setDenied] = useState(locationWasDenied());
  const [lastFill, setLastFill] = useState<SearchValues | null>(null);

  // A popular route fills the bar (S10).
  if (fillSignal && fillSignal !== lastFill) {
    setLastFill(fillSignal);
    setValues(fillSignal);
    setIssues([]);
  }

  const set = <K extends keyof SearchValues>(k: K, v: SearchValues[K]) => setValues((s) => ({ ...s, [k]: v }));
  const issueFor = (id: string) => issues.find((i) => i.id === id)?.message ?? null;

  async function useMyLocation() {
    setLocating(true);
    setLocationNote(null);
    try {
      const { lat, lng } = await getPosition();
      const a = await api.nearestAirport(lat, lng);
      set("from", airportFromAirport(a));
      setLocationNote(`Nearest airport: ${a.name}, ${a.distanceKm} km away.`);
    } catch (e) {
      if (e instanceof LocationError && e.reason === "denied") {
        setDenied(true);
        setLocationNote("Location is off. Type your departure airport instead.");
      } else if (e instanceof LocationError) {
        setLocationNote("We could not find your position. Type your departure airport instead.");
      } else if (e instanceof ApiError && e.status === 404) {
        setLocationNote("No known airport yet. Type your departure airport instead.");
      } else {
        setLocationNote("We could not find an airport near you. Type it instead.");
      }
    } finally {
      setLocating(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: FormIssue[] = [];
    if (values.from.text.trim() && !values.from.code) found.push({ id: "search-from", message: "Choose a departure airport from the list, or type its 4-letter code." });
    if (!values.to.code) found.push({ id: "search-to", message: values.to.text.trim() ? "Choose a destination airport from the list, or type its 4-letter code." : "Choose a destination." });
    if (values.date && values.date < todayInput()) found.push({ id: "search-date", message: "Choose a date in the future." });
    const n = Number(values.passengers);
    if (!Number.isInteger(n) || n < 1 || n > 9) found.push({ id: "search-passengers", message: "Enter between 1 and 9 passengers." });
    setIssues(found);
    setSignal((s) => s + 1);
    if (found.length === 0) onSubmit(values);
  }

  return (
    <form className="search-bar card" onSubmit={submit} noValidate aria-label="Search flights">
      <ErrorSummary issues={issues} signal={signal} />
      <div className="search-grid">
        <AirportField
          id="search-from"
          label="From"
          value={values.from}
          onChange={(v) => set("from", v)}
          suggest={loggedIn}
          error={issueFor("search-from")}
          placeholder={loggedIn ? "Airport, city or code" : "Code, for example LFPG"}
        >
          {loggedIn && !denied && (
            <button type="button" className="btn btn-link" onClick={useMyLocation} disabled={locating}>
              <Icon name="pin" size={16} /> {locating ? "Locating..." : "Use my location"}
            </button>
          )}
          {locationNote && (
            <p className="hint" role="status">
              {locationNote}
            </p>
          )}
        </AirportField>
        <AirportField
          id="search-to"
          label="To"
          value={values.to}
          onChange={(v) => set("to", v)}
          suggest={loggedIn}
          error={issueFor("search-to")}
          placeholder={loggedIn ? "Airport, city or code" : "Code, for example LFMN"}
        />
        <TextField
          id="search-date"
          label="Date (optional)"
          type="date"
          value={values.date}
          onChange={(v) => set("date", v)}
          min={todayInput()}
          error={issueFor("search-date")}
        />
        <TextField
          id="search-passengers"
          label="Passengers"
          type="number"
          inputMode="numeric"
          min={1}
          max={9}
          value={values.passengers}
          onChange={(v) => set("passengers", v)}
          error={issueFor("search-passengers")}
        />
      </div>
      {showNearby && values.from.code && (
        <label className="check">
          <input type="checkbox" checked={values.nearby} onChange={(e) => set("nearby", e.target.checked)} />
          <span>Include nearby airports (within {NEARBY_RADIUS_KM} km)</span>
        </label>
      )}
      <div className="search-actions">
        <button type="submit" className="btn btn-primary btn-lg">
          <Icon name="search" /> Search
        </button>
      </div>
    </form>
  );
}
