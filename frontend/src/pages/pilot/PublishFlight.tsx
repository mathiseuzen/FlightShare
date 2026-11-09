import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import { useAuth } from "../../auth/AuthContext";
import { AirportField, emptyAirport, type AirportValue } from "../../components/AirportField";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { DatePicker } from "../../components/DatePicker";
import { ErrorSummary, SelectField, TextField, type FormIssue } from "../../components/forms";
import { Banner, ErrorState, Icon, ListSkeleton, PageHeader, Spinner } from "../../components/ui";
import { centsToInput, formatDate, formatMoney, formatTime, parseAmountToCents, priceRangeError, todayInput } from "../../lib/format";
import { useAsync, useDebounced, useDocumentTitle } from "../../lib/hooks";

const MAX_SEATS = 9;

/**
 * S23: publish a flight (FR2, FR4). The suggested price comes from the quote route; the pilot may
 * move it by 30% either way. A published flight cannot be edited, so a dialog asks first.
 */
export function PublishFlight() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const aircraftQ = useAsync(() => api.aircraft(), []);

  const [from, setFrom] = useState<AirportValue>(emptyAirport);
  const [to, setTo] = useState<AirportValue>(emptyAirport);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [aircraftId, setAircraftId] = useState("");
  const [seats, setSeats] = useState("3");
  const [priceText, setPriceText] = useState("");
  const [priceTouched, setPriceTouched] = useState(false);
  const [issues, setIssues] = useState<FormIssue[]>([]);
  const [signal, setSignal] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  useDocumentTitle("Publish a flight");

  const verified = user?.licenceStatus === "verified";
  const aircraft = aircraftQ.data ?? [];
  const chosen = aircraft.find((a) => String(a.id) === aircraftId);
  const seatsN = Number(seats);

  // The price depends on route, aircraft and seats: ask the server when all four are known.
  const quoteKey = useMemo(() => {
    const ok = from.code && to.code && from.code !== to.code && chosen && Number.isInteger(seatsN) && seatsN >= 1 && seatsN <= MAX_SEATS;
    return ok ? JSON.stringify({ departureCode: from.code, destinationCode: to.code, aircraftId: chosen.id, seats: seatsN }) : "";
  }, [from.code, to.code, chosen, seatsN]);
  const debouncedKey = useDebounced(quoteKey, 400);
  const quoteQ = useAsync(async () => (debouncedKey ? api.quote(JSON.parse(debouncedKey)) : null), [debouncedKey]);
  const quote = debouncedKey && debouncedKey === quoteKey ? quoteQ.data : null;
  const quoting = quoteKey !== "" && (quoteKey !== debouncedKey || quoteQ.loading);

  // Until the pilot types a price, the field follows the suggestion.
  useEffect(() => {
    if (quote && !priceTouched) setPriceText(centsToInput(quote.suggestedPrice.amount));
  }, [quote, priceTouched]);

  const cents = parseAmountToCents(priceText);
  const livePriceError = quote && priceText !== "" ? priceRangeError(cents, quote.minPrice, quote.maxPrice) : null;
  const issueFor = (id: string) => issues.find((i) => i.id === id)?.message ?? null;

  function validate(): FormIssue[] {
    const found: FormIssue[] = [];
    if (!from.code) found.push({ id: "pf-from", message: "Choose the departure airport." });
    if (!to.code) found.push({ id: "pf-to", message: "Choose the destination airport." });
    if (from.code && from.code === to.code) found.push({ id: "pf-to", message: "The destination must differ from the departure." });
    if (!date || date < todayInput()) found.push({ id: "pf-date", message: "Choose a date in the future." });
    if (!time) found.push({ id: "pf-time", message: "Choose a departure time." });
    else if (date && new Date(`${date}T${time}`).getTime() <= Date.now()) found.push({ id: "pf-time", message: "Choose a time in the future." });
    if (!chosen) found.push({ id: "pf-aircraft", message: "Choose an aircraft." });
    if (!Number.isInteger(seatsN) || seatsN < 1 || seatsN > MAX_SEATS) found.push({ id: "pf-seats", message: `You offer between 1 and ${MAX_SEATS} seats.` });
    if (quote) {
      const e = priceRangeError(cents, quote.minPrice, quote.maxPrice);
      if (e) found.push({ id: "pf-price", message: e });
    } else if (found.length === 0) {
      found.push({ id: "pf-price", message: quoting ? "Wait for the suggested price." : "The suggested price is not available yet." });
    }
    return found;
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const found = validate();
    setIssues(found);
    setSignal((n) => n + 1);
    if (found.length === 0) setConfirming(true);
  }

  async function publish() {
    if (!chosen || !quote || cents === null) return;
    setBusy(true);
    try {
      const published = await api.publishFlight({
        departureCode: from.code,
        destinationCode: to.code,
        aircraftId: chosen.id,
        seats: seatsN,
        departureAt: new Date(`${date}T${time}`).toISOString(),
        priceCents: cents,
      });
      navigate(`/flights/${published.id}`, { replace: true, state: { flash: "Flight published." } });
    } catch (err) {
      const apiErr = toApiError(err);
      const target =
        apiErr.code === "PRICE_OUT_OF_RANGE" ? "pf-price" : apiErr.code === "AIRPORT_NOT_FOUND" ? "pf-from" : apiErr.code === "AIRCRAFT_NOT_FOUND" ? "pf-aircraft" : "pf-from";
      const message =
        apiErr.code === "LICENCE_NOT_VERIFIED"
          ? "Your licence is not verified yet, so you cannot publish."
          : apiErr.status === 0
            ? "Cannot reach the server. Nothing was published."
            : apiErr.message;
      setIssues([{ id: target, message }]);
      setSignal((n) => n + 1);
      setConfirming(false);
      setBusy(false);
    }
  }

  if (aircraftQ.loading && !aircraftQ.data) return <div className="page narrow"><ListSkeleton count={1} /></div>;
  if (aircraftQ.error) return <div className="page narrow"><ErrorState error={aircraftQ.error} onRetry={aircraftQ.reload} /></div>;

  return (
    <div className="page narrow">
      <PageHeader title="Publish a flight" subtitle="Offer your empty seats. Passengers share the cost with you." />
      {!verified && (
        <div className="locked-note" role="status">
          <span className="locked-icon" aria-hidden="true">
            <Icon name="lock" size={20} />
          </span>
          <div>
            <p>
              <strong>Publishing is locked.</strong>
            </p>
            <p>
              {user?.licenceStatus === "refused" ? "Your licence was rejected." : "Your licence is waiting for an admin check."} You can publish once it is
              verified.
            </p>
          </div>
        </div>
      )}
      <form className="card stack" onSubmit={submit} noValidate aria-label="Flight">
        {aircraft.length === 0 && (
          <Banner tone="info">
            You have no aircraft yet. <Link to="/pilot/aircraft/new">Add an aircraft</Link> first: its fuel consumption sets the price.
          </Banner>
        )}

        <ErrorSummary issues={issues} signal={signal} />

        <h2 className="form-section">Route and time</h2>
        <AirportField id="pf-from" label="From" value={from} onChange={setFrom} error={issueFor("pf-from")} />
        <AirportField id="pf-to" label="To" value={to} onChange={setTo} error={issueFor("pf-to")} />

        <div className="grid-2">
          <DatePicker id="pf-date" label="Date" value={date} onChange={setDate} min={todayInput()} error={issueFor("pf-date")} />
          <TextField id="pf-time" label="Departure time" type="time" value={time} onChange={setTime} error={issueFor("pf-time")} />
        </div>

        <h2 className="form-section">Aircraft and seats</h2>
        <SelectField
          id="pf-aircraft"
          label="Aircraft"
          value={aircraftId}
          onChange={setAircraftId}
          options={aircraft.map((a) => ({ value: String(a.id), label: `${a.model} (${a.registration})` }))}
          placeholder="Choose an aircraft"
          error={issueFor("pf-aircraft")}
        />
        <TextField
          id="pf-seats"
          label="Seats offered"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_SEATS}
          value={seats}
          onChange={setSeats}
          error={issueFor("pf-seats")}
        />

        <section className="price-box stack-sm" aria-labelledby="sugg-h" aria-live="polite">
          <h2 id="sugg-h">Suggested price per passenger</h2>
          {quote ? (
            <p className="big-price">{formatMoney(quote.suggestedPrice)}</p>
          ) : quoting ? (
            <p>
              <Spinner label="Calculating the price" /> Calculating...
            </p>
          ) : quoteQ.error && quoteKey ? (
            <Banner tone="danger" role="alert">
              {quoteQ.error.code === "AIRPORT_NOT_FOUND" ? "One of the airports is not in France or is unknown." : quoteQ.error.message}
            </Banner>
          ) : (
            <p className="muted">Choose the route, the aircraft and the seats to see the price.</p>
          )}

          {quote && chosen && (
            <details>
              <summary>How it is calculated</summary>
              <ul className="breakdown">
                <li>
                  Distance {quote.distanceKm} km at {chosen.cruiseSpeedKmh} km/h
                </li>
                <li>Fuel burn {chosen.fuelBurnLitresPerHour} L/h, at the platform fuel price</li>
                <li>
                  Fuel cost split between {seatsN} {seatsN === 1 ? "passenger" : "passengers"} and you: {seatsN} + 1 = {seatsN + 1} shares
                </li>
              </ul>
            </details>
          )}
        </section>

        <TextField
          id="pf-price"
          label="Your price per passenger"
          inputMode="decimal"
          suffix={quote?.suggestedPrice.currency ?? "EUR"}
          value={priceText}
          onChange={(v) => {
            setPriceText(v);
            setPriceTouched(true);
          }}
          disabled={!quote}
          error={issueFor("pf-price") ?? livePriceError}
          hint={
            quote
              ? `Allowed: ${formatMoney(quote.minPrice)} to ${formatMoney(quote.maxPrice)} (-30% / +30%)`
              : "The allowed range appears with the suggested price."
          }
        />

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={!verified || busy || aircraft.length === 0}>
          {verified ? <Icon name="plus" /> : <Icon name="lock" />} Publish
        </button>
        <p className="hint">You cannot change a published flight.</p>
      </form>

      <ConfirmDialog
        open={confirming}
        title="Publish this flight?"
        confirmLabel="Publish"
        cancelLabel="Go back"
        busy={busy}
        onConfirm={publish}
        onCancel={() => setConfirming(false)}
      >
        <p>
          <strong>
            {from.code} &rarr; {to.code}
          </strong>
          {date && time ? ` · ${formatDate(`${date}T${time}`)}, ${formatTime(`${date}T${time}`)}` : ""}
        </p>
        <p>
          {seatsN} {seatsN === 1 ? "seat" : "seats"} at {cents !== null && quote ? formatMoney({ amount: cents, currency: quote.suggestedPrice.currency }) : ""} per passenger.
        </p>
        <p>You cannot change a published flight afterwards.</p>
      </ConfirmDialog>
    </div>
  );
}
