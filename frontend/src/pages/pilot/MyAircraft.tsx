import { Link } from "react-router-dom";
import { api } from "../../api/endpoints";
import { useAuth } from "../../auth/AuthContext";
import { Flash } from "../../components/Flash";
import { LicenceBadge } from "../../components/StatusBadge";
import { Banner, EmptyState, ErrorState, ListSkeleton, PageHeader } from "../../components/ui";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

/** S21: the pilot's aircraft (FR2), and the licence status banner of the pilot home (S20, FR1). */
export function MyAircraft() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.aircraft(), []);
  useDocumentTitle("My aircraft");
  const licence = user?.licenceStatus ?? null;

  return (
    <div className="page narrow-wide stack">
      <Flash />
      <PageHeader
        title="My aircraft"
        action={
          <Link to="/pilot/aircraft/new" className="btn btn-primary">
            + Add
          </Link>
        }
      />

      {(licence === "pending" || licence === "refused") && (
        <Banner tone="warning">
          <p>
            <LicenceBadge status={licence} />
          </p>
          <p>
            {licence === "pending"
              ? "You can publish a flight once an admin approves your licence."
              : "Your licence was rejected. Contact the FlightShare team to fix it."}
          </p>
        </Banner>
      )}

      {loading && !data ? (
        <ListSkeleton count={2} />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (data ?? []).length === 0 ? (
        <EmptyState action={<Link to="/pilot/aircraft/new" className="btn btn-primary">Add an aircraft</Link>}>
          No aircraft yet. Add one before you publish a flight.
        </EmptyState>
      ) : (
        <div className="stack">
          {(data ?? []).map((a) => (
            <article key={a.id} className="card stack-sm">
              <p className="bc-title">
                <strong>{a.model}</strong> · {a.registration}
              </p>
              <p className="muted">
                Cruise speed {a.cruiseSpeedKmh} km/h · Fuel {a.fuelBurnLitresPerHour} L/h
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
