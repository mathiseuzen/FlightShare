import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api/endpoints";
import { BookingBadge } from "../../components/StatusBadge";
import { ErrorState, Icon, ListSkeleton } from "../../components/ui";
import { formatDate, formatMoney, formatTime, seatsLabel } from "../../lib/format";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

/** S15: booking confirmed (FR12). */
export function BookingConfirmed() {
  const id = Number(useParams().id);
  const heading = useRef<HTMLHeadingElement>(null);
  const { data, error, loading, reload } = useAsync(async () => {
    const list = await api.bookings();
    const b = list.find((x) => x.id === id);
    if (!b) throw new Error("This booking does not exist.");
    return b;
  }, [id]);
  useDocumentTitle("Booking confirmed");
  useEffect(() => {
    if (data) heading.current?.focus();
  }, [data]);

  if (loading && !data) return <div className="page narrow"><ListSkeleton count={1} /></div>;
  if (error || !data) return <div className="page narrow"><ErrorState error={error} onRetry={reload} /></div>;

  const f = data.flight;
  return (
    <div className="page narrow">
      <div className="card stack">
        <h1 tabIndex={-1} ref={heading}>
          <Icon name="check" size={26} /> Booking confirmed
        </h1>
        <dl className="kv">
          <div>
            <dt>Flight</dt>
            <dd>
              {f.departure.code} &rarr; {f.destination.code}
            </dd>
          </div>
          <div>
            <dt>Departure</dt>
            <dd>
              {formatDate(f.departureAt)}, {formatTime(f.departureAt)}
            </dd>
          </div>
          <div>
            <dt>Seats</dt>
            <dd>{seatsLabel(data.seats)}</dd>
          </div>
          <div>
            <dt>Paid</dt>
            <dd>{formatMoney(data.total)}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>
              <BookingBadge status={data.status} />
            </dd>
          </div>
        </dl>
        <Link to="/bookings" className="btn btn-primary btn-lg">
          View my bookings
        </Link>
      </div>
    </div>
  );
}
