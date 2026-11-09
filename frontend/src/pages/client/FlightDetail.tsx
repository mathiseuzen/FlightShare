import { Suspense, lazy, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import { homeFor, useAuth } from "../../auth/AuthContext";
import { Flash } from "../../components/Flash";
import { SelectField } from "../../components/forms";
import { PriceBlock } from "../../components/PriceBlock";
import { FlightBadge } from "../../components/StatusBadge";
import { Banner, BackLink, ErrorState, ListSkeleton, Spinner } from "../../components/ui";
import { flightState, formatDateLong, formatTime, seatsLabel, shortName } from "../../lib/format";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

const RouteMap = lazy(() => import("../../components/RouteMap"));

/** S12: flight detail (FR7) and seat request (FR5): the client asks, the pilot approves later. */
export function FlightDetail() {
  const id = Number(useParams().id);
  const { user } = useAuth();
  const { data: flight, error, loading, reload } = useAsync(() => api.flight(id), [id]);
  const navigate = useNavigate();
  const [seats, setSeats] = useState("1");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function requestSeats() {
    setBusy(true);
    setProblem(null);
    try {
      await api.requestSeats(id, Number(seats));
      navigate("/bookings", { state: { flash: "Request sent. The pilot will approve or reject it." } });
    } catch (e) {
      const err = toApiError(e);
      setProblem(err.status === 0 ? "Cannot reach the server. Try again." : err.message);
      if (err.code === "SEATS_UNAVAILABLE") reload();
    } finally {
      setBusy(false);
    }
  }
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

  const back = user ? homeFor(user.role) : "/";
  const backLabel = user?.role === "pilot" ? "My aircraft" : "Search";

  if (!Number.isInteger(id) || id < 1) return <div className="page"><ErrorState error={new Error("This flight does not exist.")} /></div>;
  if (loading && !flight) return <div className="page"><ListSkeleton count={1} /></div>;
  if (error || !flight) return <div className="page"><ErrorState error={error} onRetry={reload} /></div>;

  const state = flightState(flight);

  return (
    <div className="page narrow-wide stack">
      <BackLink to={back}>{backLabel}</BackLink>
      <Flash />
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

      <section className="card stack" aria-labelledby="price-h">
        <h2 id="price-h">Price</h2>
        <PriceBlock pricePerPassenger={flight.price} />
        <p className="muted">The price is the cost of the flight split between the passengers and the pilot.</p>
      </section>
      {user?.role === "client" && state === "upcoming" && (
        <section className="card stack" aria-labelledby="request-h">
          <h2 id="request-h">Request seats</h2>
          {problem && <Banner tone="danger" role="alert">{problem}</Banner>}
          {flight.seatsLeft > 0 ? (
            <>
              <SelectField
                id="seats"
                label="Passengers"
                value={seats}
                onChange={setSeats}
                options={Array.from({ length: flight.seatsLeft }, (_, i) => ({ value: String(i + 1), label: seatsLabel(i + 1) }))}
              />
              <PriceBlock pricePerPassenger={flight.price} seats={Number(seats)} />
              <p className="muted">Nothing is charged. Your seats are kept only once the pilot approves.</p>
              <div className="card-actions">
                <button type="button" className="btn btn-primary" disabled={busy} onClick={requestSeats}>
                  {busy ? "Sending…" : "Send request"}
                </button>
              </div>
            </>
          ) : (
            <p>This flight is full.</p>
          )}
        </section>
      )}
    </div>
  );
}
