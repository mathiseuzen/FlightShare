import { Suspense, lazy, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import { useAuth } from "../../auth/AuthContext";
import { Flash } from "../../components/Flash";
import { SelectField } from "../../components/forms";
import { PriceBlock } from "../../components/PriceBlock";
import { FlightBadge } from "../../components/StatusBadge";
import { BackButton, Banner, ErrorState, Icon, ListSkeleton, Spinner } from "../../components/ui";
import { flightState, formatDateLong, formatTime, seatsLabel, shortName } from "../../lib/format";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

const RouteMap = lazy(() => import("../../components/RouteMap"));

/** S12: flight detail (FR7) and seat request (FR5): the client asks, the pilot approves later. */
export function FlightDetail() {
  const id = Number(useParams().id);
  const { user } = useAuth();
  const { data: flight, error, loading, reload } = useAsync(() => api.flight(id), [id]);
  const navigate = useNavigate();
  // The passengers asked in the search come with the link (FlightCard).
  const asked = Number(useSearchParams()[0].get("passengers") ?? "1");
  const [seats, setSeats] = useState(String(Number.isInteger(asked) && asked > 1 ? asked : 1));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function requestSeats(n: number) {
    setBusy(true);
    setProblem(null);
    try {
      await api.requestSeats(id, n);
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

  if (!Number.isInteger(id) || id < 1) return <div className="page"><ErrorState error={new Error("This flight does not exist.")} /></div>;
  if (loading && !flight) return <div className="page"><ListSkeleton count={1} /></div>;
  if (error || !flight) return <div className="page"><ErrorState error={error} onRetry={reload} /></div>;

  const state = flightState(flight);

  const place = (a: typeof flight.departure) => `${a.name}${a.city !== a.name ? `, ${a.city}` : ""}`;
  const seatsValue = Math.min(Number(seats), flight.seatsLeft) || 1;

  return (
    <div className="page">
      <BackButton />
      <Flash />
      <header className="flight-hero">
        <div className="fh-top">
          <FlightBadge state={state} />
          <p className="fh-when">
            <Icon name="calendar" size={16} /> {formatDateLong(flight.departureAt)} · <span className="num">{formatTime(flight.departureAt)}</span>
          </p>
        </div>
        <h1 className="fh-route">
          <span className="fh-stop">
            <span className="code">{flight.departure.code}</span>
            <span className="fh-city">{flight.departure.city}</span>
          </span>
          <span className="fh-path" aria-hidden="true">
            <span className="line" />
            <Icon name="plane" size={20} />
            <span className="line" />
          </span>
          <span className="sr-only">to</span>
          <span className="fh-stop fh-stop-end">
            <span className="code">{flight.destination.code}</span>
            <span className="fh-city">{flight.destination.city}</span>
          </span>
        </h1>
      </header>

      <div className="detail-layout">
        <div className="stack">
          <section className="card stack" aria-labelledby="flight-h">
            <h2 id="flight-h">Flight</h2>
            <dl className="kv">
              <div>
                <dt>From</dt>
                <dd>
                  {place(flight.departure)} ({flight.departure.code})
                </dd>
              </div>
              <div>
                <dt>To</dt>
                <dd>
                  {place(flight.destination)} ({flight.destination.code})
                </dd>
              </div>
              <div>
                <dt>Distance</dt>
                <dd className="num">{flight.distanceKm} km</dd>
              </div>
              <div>
                <dt>Aircraft</dt>
                <dd>
                  {flight.aircraft.model} ({flight.aircraft.registration})
                </dd>
              </div>
              <div>
                <dt>Pilot</dt>
                <dd>
                  {shortName(flight.pilot.name)} <span className="verified"><Icon name="shield" size={16} /> Licence verified</span>
                </dd>
              </div>
              <div>
                <dt>Seats</dt>
                <dd className="num">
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
        </div>

        <aside className="detail-aside stack" aria-label="Price and seats">
          {user?.role === "client" && state === "upcoming" ? (
            <section className="card stack request-card" aria-labelledby="request-h">
              <h2 id="request-h">Request seats</h2>
              {problem && <Banner tone="danger" role="alert">{problem}</Banner>}
              {flight.seatsLeft > 0 ? (
                <>
                  <SelectField
                    id="seats"
                    label="Passengers"
                    value={String(seatsValue)}
                    onChange={setSeats}
                    options={Array.from({ length: flight.seatsLeft }, (_, i) => ({ value: String(i + 1), label: seatsLabel(i + 1) }))}
                  />
                  <PriceBlock pricePerPassenger={flight.price} seats={seatsValue} />
                  <button type="button" className="btn btn-primary btn-lg btn-block" disabled={busy} aria-busy={busy} onClick={() => requestSeats(seatsValue)}>
                    {busy && <Spinner label="Sending" />} Send request
                  </button>
                  <p className="hint">Nothing is charged. Your seats are kept only once the pilot approves.</p>
                </>
              ) : (
                <>
                  <PriceBlock pricePerPassenger={flight.price} />
                  <p>
                    <strong>This flight is full.</strong>
                  </p>
                </>
              )}
            </section>
          ) : (
            <section className="card stack" aria-labelledby="price-h">
              <h2 id="price-h">Price</h2>
              <PriceBlock pricePerPassenger={flight.price} />
            </section>
          )}
          <p className="hint">The price is the cost of the flight split between the passengers and the pilot.</p>
        </aside>
      </div>
    </div>
  );
}
