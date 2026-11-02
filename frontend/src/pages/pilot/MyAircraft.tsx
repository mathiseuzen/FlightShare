import { Link } from "react-router-dom";
import { api } from "../../api/endpoints";
import { Flash } from "../../components/Flash";
import { EmptyState, ErrorState, ListSkeleton, PageHeader } from "../../components/ui";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

/** S21: the pilot's aircraft (FR2). */
export function MyAircraft() {
  const { data, error, loading, reload } = useAsync(() => api.aircraft(), []);
  useDocumentTitle("My aircraft");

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
              {/* No Edit button: the back-end has no route to change an aircraft yet (docs/api.md). */}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
