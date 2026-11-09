import { Link } from "react-router-dom";
import { api } from "../../api/endpoints";
import { useAuth } from "../../auth/AuthContext";
import { Flash } from "../../components/Flash";
import { LicenceBadge } from "../../components/StatusBadge";
import { Banner, EmptyState, ErrorState, Icon, ListSkeleton, PageHeader } from "../../components/ui";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

/** S21: the pilot's aircraft (FR2), and the licence status banner of the pilot home (S20, FR1). */
export function MyAircraft() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.aircraft(), []);
  useDocumentTitle("My aircraft");
  const licence = user?.licenceStatus ?? null;

  return (
    <div className="page narrow-wide">
      <Flash />
      <PageHeader
        title="My aircraft"
        subtitle="Their fuel consumption sets the suggested price of your flights."
        action={
          <Link to="/pilot/aircraft/new" className="btn btn-secondary btn-sm">
            <Icon name="plus" /> Add an aircraft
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
        <EmptyState icon="plane" title="No aircraft yet" action={<Link to="/pilot/aircraft/new" className="btn btn-primary">Add an aircraft</Link>}>
          Add one before you publish a flight.
        </EmptyState>
      ) : (
        <div className="stack">
          {(data ?? []).map((a) => (
            <article key={a.id} className="card list-card">
              <div className="lc-head">
                <div className="lc-person">
                  <span className="avatar avatar-square" aria-hidden="true">
                    <Icon name="plane" />
                  </span>
                  <div>
                    <p className="lc-title">{a.model}</p>
                    <p className="lc-sub code">{a.registration}</p>
                  </div>
                </div>
              </div>
              <dl className="facts">
                <div>
                  <dt>
                    <Icon name="gauge" size={16} /> Cruise speed
                  </dt>
                  <dd className="num">{a.cruiseSpeedKmh} km/h</dd>
                </div>
                <div>
                  <dt>
                    <Icon name="fuel" size={16} /> Fuel
                  </dt>
                  <dd className="num">{a.fuelBurnLitresPerHour} L/h</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
