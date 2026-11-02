import { Suspense, lazy, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import { PriceBlock } from "../../components/PriceBlock";
import { FlightBadge } from "../../components/StatusBadge";
import { BackLink, Banner, ErrorState, ListSkeleton, Spinner } from "../../components/ui";
import { HOLD_MINUTES } from "../../components/HoldTimer";
import { flightState, formatDateLong, formatTime, seatsLabel, shortName } from "../../lib/format";
import { useAsync, useDocumentTitle, useOnline } from "../../lib/hooks";

const RouteMap = lazy(() => import("../../components/RouteMap"));

/** S12: flight detail and booking (FR5, FR11, FR15). */
export function FlightDetail() {
  const id = Number(useParams().id);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const online = useOnline();
  const [seats, setSeats] = useState(Math.max(1, Number(params.get("passengers")) || 1));
  const [busy, setBusy] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);

  const { data: flight, error, loading, reload } = useAsync(() => api.flight(id), [id]);
  // Airport positions for the map. The map is a bonus: if they cannot be loaded, it is left out.
  const { data: points } = useAsync(
    async () => {
      if (!flight) return null;
      try {
        const [from, to] = await Promise.all([api.airport(flight.departure.code), api.airport(flight.destination.code)]);
        return { from, to };
      } catch {
        return null;
      }
    },
    [flight?.departure.code, flight?.destination.code],
  );
  useDocumentTitle(flight ? `${flight.departure.code} to ${flight.destination.code}` : "Flight");

  if (!Number.isInteger(id) || id < 1) return <ErrorState error={new Error("This flight does not exist.")} />;
  if (loading && !flight) return <div className="page"><ListSkeleton count={1} /></div>;
  if (error || !flight) return <div className="page"><ErrorState error={error} onRetry={reload} /></div>;

  const state = flightState(flight);
  const bookable = flight.status === "published" && state === "upcoming" && flight.seatsLeft > 0;
  const clamped = Math.min(Math.max(1, seats), Math.max(1, flight.seatsLeft));

  async function book() {
    if (!flight) return;
    setBusy(true);
    setBookError(null);
    try {
      const booking = await api.createBooking(flight.id, clamped);
      navigate(`/bookings/${booking.id}/pay`);
    } catch (e) {
      const err = toApiError(e);
      setBookError(
        err.status === 409
          ? "Not enough seats left. Nothing was held and nothing was charged."
          : err.status === 0
            ? "Cannot reach the server. Nothing was held."
            : err.message,
      );
      if (err.status === 409) reload(); // show the seats that are really left
      setBusy(false);
    }
  }

  return (
    <div className="page narrow-wide stack">
      <BackLink to="/search">Results</BackLink>
      <header className="stack-sm">
        <h1>
          {flight.departure.code} <span aria-hidden="true">&rarr;</span>
          <span className="sr-only">to</span> {flight.destination.code}
        </h1>
        <p className="lead">
          {formatDateLong(flight.departureAt)} · {formatTime(flight.departureAt)}
        </p>
        <FlightBadge state={state} />
      </header>

      <section className="card stack" aria-labelledby="flight-h">
        <h2 id="flight-h">Flight</h2>
        <dl className="kv">
          <div>
            <dt>From</dt>
            <dd>
              {flight.departure.name}
              {flight.departure.city !== flight.departure.name ? `, ${flight.departure.city}` : ""} ({flight.departure.code})
            </dd>
          </div>
          <div>
            <dt>To</dt>
            <dd>
              {flight.destination.name}
              {flight.destination.city !== flight.destination.name ? `, ${flight.destination.city}` : ""} ({flight.destination.code})
            </dd>
          </div>
          <div>
            <dt>Distance</dt>
            <dd>{flight.distanceKm} km</dd>
          </div>
          <div>
            <dt>Aircraft</dt>
            <dd>
              {flight.aircraft.model} ({flight.aircraft.registration})
            </dd>
          </div>
          <div>
            <dt>Pilot</dt>
            <dd>{shortName(flight.pilot.name)} · licence verified</dd>
          </div>
          <div>
            <dt>Seats</dt>
            <dd>
              {seatsLabel(flight.seatsLeft)} left of {flight.seats}
            </dd>
          </div>
        </dl>
        {points && (
          <Suspense fallback={<Spinner label="Loading the map" />}>
            <RouteMap from={points.from} to={points.to} />
          </Suspense>
        )}
      </section>

      <section className="card stack" aria-labelledby="book-h">
        <h2 id="book-h">Book your seats</h2>
        {!bookable ? (
          <Banner tone="warning">
            {flight.seatsLeft === 0 ? "No seat left on this flight." : "This flight is not open for booking."}
          </Banner>
        ) : (
          <>
            <div className="field">
              <span className="label" id="seats-label">
                Seats
              </span>
              <div className="stepper" role="group" aria-labelledby="seats-label">
                <button type="button" className="btn btn-secondary btn-icon" aria-label="One seat less" onClick={() => setSeats(clamped - 1)} disabled={clamped <= 1 || busy}>
                  &minus;
                </button>
                <output aria-live="polite" className="stepper-value">
                  {clamped}
                </output>
                <button
                  type="button"
                  className="btn btn-secondary btn-icon"
                  aria-label="One seat more"
                  onClick={() => setSeats(clamped + 1)}
                  disabled={clamped >= flight.seatsLeft || busy}
                >
                  +
                </button>
                <span className="muted">({flight.seatsLeft} left)</span>
              </div>
            </div>

            <PriceBlock pricePerPassenger={flight.price} seats={clamped} />
            <p className="muted">
              Your seats are held for {HOLD_MINUTES} minutes after you press the button. Nothing is charged until you pay.
            </p>
            {bookError && <Banner tone="danger" role="alert">{bookError}</Banner>}
            <button type="button" className="btn btn-primary btn-lg" onClick={book} disabled={busy || !online}>
              {busy && <Spinner label="Holding your seats" />} Book and pay
            </button>
          </>
        )}
      </section>
    </div>
  );
}
