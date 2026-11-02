import { useState } from "react";
import { Link } from "react-router-dom";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import type { PilotFlight } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { Flash } from "../../components/Flash";
import { FlightBadge, LicenceBadge, PayoutBadge } from "../../components/StatusBadge";
import { Banner, EmptyState, ErrorState, ListSkeleton, Notice, PageHeader, Spinner } from "../../components/ui";
import { flightState, formatDate, formatMoney, formatTime, seatsLabel } from "../../lib/format";
import { LocationError, getPosition } from "../../lib/geo";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

/** S20 and S24: the pilot's home. Flights with seats booked, cancel flight, end of flight (FR2, FR16, FR17). */
export function MyFlights() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.pilotFlights(), []);
  const [target, setTarget] = useState<PilotFlight | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useDocumentTitle("My flights");

  const licence = user?.licenceStatus ?? null;

  async function run(id: number, action: () => Promise<string>) {
    setBusyId(id);
    setProblem(null);
    setNotice(null);
    try {
      setNotice(await action());
      reload();
    } catch (e) {
      const err = toApiError(e);
      setProblem(err.status === 0 ? "Cannot reach the server. Try again." : err.message);
    } finally {
      setBusyId(null);
      setTarget(null);
    }
  }

  const cancelFlight = (f: PilotFlight) =>
    run(f.id, async () => {
      await api.cancelFlight(f.id);
      return "Flight cancelled. Booked clients are refunded in full.";
    });

  const endFlight = (f: PilotFlight) =>
    run(f.id, async () => {
      await api.endFlight(f.id);
      return "Flight ended. The payout is on its way (simulated).";
    });

  const checkArrival = (f: PilotFlight) =>
    run(f.id, async () => {
      try {
        const { lat, lng } = await getPosition(); // used once, never stored (NFR7)
        const r = await api.arrivalCheck(f.id, lat, lng);
        return r.arrived ? "Arrival detected. The payout is on its way (simulated)." : "You are not at the destination yet.";
      } catch (e) {
        if (e instanceof LocationError) {
          throw new Error(e.reason === "denied" ? "Location is off. Use the End of flight button instead." : "We could not find your position. Use the End of flight button instead.");
        }
        throw e;
      }
    });

  return (
    <div className="page narrow-wide stack">
      <Flash />
      <PageHeader title="My flights" />
      {notice && <Notice>{notice}</Notice>}
      {problem && <Banner tone="danger" role="alert">{problem}</Banner>}

      {(licence === "pending" || licence === "refused") && (
        <Banner tone="warning">
          <p>
            <LicenceBadge status={licence} />
          </p>
          <p>
            {licence === "pending"
              ? "You can publish once an admin approves your licence."
              : "Your licence was rejected. Contact the FlightShare team to fix it."}
          </p>
        </Banner>
      )}

      {loading && !data ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (data ?? []).length === 0 ? (
        <EmptyState action={licence === "verified" ? <Link to="/pilot/publish" className="btn btn-primary">Publish a flight</Link> : undefined}>
          No flights yet.
        </EmptyState>
      ) : (
        <div className="stack">
          {(data ?? []).map((f) => {
            const state = flightState(f);
            const departed = state === "departed";
            const busy = busyId === f.id;
            return (
              <article key={f.id} className="card stack-sm" aria-label={`${f.departure.code} to ${f.destination.code}, ${formatDate(f.departureAt)}`}>
                <div className="row between wrap">
                  <p className="bc-title">
                    <strong>
                      {f.departure.code} &rarr; {f.destination.code}
                    </strong>{" "}
                    · {formatDate(f.departureAt)}, {formatTime(f.departureAt)}
                  </p>
                  <FlightBadge state={state} />
                </div>
                <p>
                  {seatsLabel(f.seats)} · {f.bookedSeats} booked · {formatMoney(f.price)} per passenger
                </p>
                {departed && f.payout?.status !== "paid" && <p className="muted">Arrival not detected yet.</p>}
                {f.payout && (
                  <p>
                    Payout: <PayoutBadge status={f.payout.status} />
                  </p>
                )}
                <div className="card-actions">
                  {state === "upcoming" && (
                    <>
                      <button type="button" className="btn btn-secondary" onClick={() => setTarget(f)} disabled={busy}>
                        Cancel flight
                      </button>
                      <button type="button" className="btn btn-secondary" disabled aria-describedby={`end-hint-${f.id}`}>
                        End of flight
                      </button>
                      <span id={`end-hint-${f.id}`} className="hint">
                        Available after {formatTime(f.departureAt)} on {formatDate(f.departureAt)}.
                      </span>
                    </>
                  )}
                  {departed && (
                    <>
                      <button type="button" className="btn btn-primary" onClick={() => endFlight(f)} disabled={busy}>
                        {busy && <Spinner label="Working" />} End of flight
                      </button>
                      <button type="button" className="btn btn-secondary" onClick={() => checkArrival(f)} disabled={busy}>
                        Check arrival with my location
                      </button>
                    </>
                  )}
                  {f.payout && (
                    <Link to={`/pilot/flights/${f.id}/payout`} className="btn btn-link">
                      Details
                    </Link>
                  )}
                </div>
                {/* A published flight cannot be edited (FR2): there is no Edit button. */}
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={target !== null}
        title="Cancel this flight?"
        confirmLabel="Cancel flight"
        cancelLabel="Keep flight"
        danger
        busy={busyId !== null}
        onConfirm={() => target && cancelFlight(target)}
        onCancel={() => setTarget(null)}
      >
        {target && (
          <>
            <p>
              <strong>
                {target.departure.code} &rarr; {target.destination.code}
              </strong>{" "}
              · {formatDate(target.departureAt)}, {formatTime(target.departureAt)}
            </p>
            <p>
              {target.bookingsCount === 0
                ? "Nobody has booked this flight."
                : `${target.bookingsCount} ${target.bookingsCount === 1 ? "client" : "clients"} will be refunded in full.`}{" "}
              You will receive nothing for this flight.
            </p>
          </>
        )}
      </ConfirmDialog>
    </div>
  );
}
