import { Suspense, lazy } from "react";
import { useParams } from "react-router-dom";
import { api } from "../../api/endpoints";
import { homeFor, useAuth } from "../../auth/AuthContext";
import { Flash } from "../../components/Flash";
import { PriceBlock } from "../../components/PriceBlock";
import { FlightBadge } from "../../components/StatusBadge";
import { BackLink, ErrorState, ListSkeleton, Spinner } from "../../components/ui";
import { flightState, formatDateLong, formatTime, seatsLabel, shortName } from "../../lib/format";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

const RouteMap = lazy(() => import("../../components/RouteMap"));

/** S12: flight detail (FR7): route, date, aircraft, pilot, seats left and price per passenger. */
export function FlightDetail() {
  const id = Number(useParams().id);
  const { user } = useAuth();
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
    </div>
  );
}
