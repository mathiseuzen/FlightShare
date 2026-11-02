import { useParams } from "react-router-dom";
import { api } from "../../api/endpoints";
import { PayoutBadge } from "../../components/StatusBadge";
import { BackLink, ErrorState, ListSkeleton, TestModeBanner } from "../../components/ui";
import { formatDateShort, formatDateTime, formatMoney, seatsLabel } from "../../lib/format";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

/** S25: payout of one flight (FR17). Simulated in test mode. */
export function Payout() {
  const id = Number(useParams().id);
  const { data, error, loading, reload } = useAsync(async () => {
    const list = await api.pilotFlights();
    const f = list.find((x) => x.id === id);
    if (!f) throw new Error("This flight does not exist.");
    return f;
  }, [id]);
  useDocumentTitle("Payout");

  if (loading && !data) return <div className="page narrow"><ListSkeleton count={1} /></div>;
  if (error || !data) return <div className="page narrow"><ErrorState error={error} onRetry={reload} /></div>;

  const p = data.payout;
  return (
    <div className="page narrow stack">
      <TestModeBanner>Test mode: no real transfer.</TestModeBanner>
      <BackLink to="/pilot/flights">My flights</BackLink>
      <div className="card stack">
        <h1>Payout</h1>
        <dl className="kv">
          <div>
            <dt>Flight</dt>
            <dd>
              {data.departure.code} &rarr; {data.destination.code} · {formatDateShort(data.departureAt)}
            </dd>
          </div>
          <div>
            <dt>Arrival</dt>
            <dd>{p?.arrivalAt ? `Detected ${formatDateTime(p.arrivalAt)}` : "Not detected yet"}</dd>
          </div>
          <div>
            <dt>Seats</dt>
            <dd>
              {seatsLabel(data.bookedSeats)} × {formatMoney(data.price)}
            </dd>
          </div>
          <div>
            <dt>Amount</dt>
            <dd>{p ? `${formatMoney(p.amount)} (no commission)` : "Not available yet"}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{p ? <PayoutBadge status={p.status} /> : "No payout for this flight"}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
