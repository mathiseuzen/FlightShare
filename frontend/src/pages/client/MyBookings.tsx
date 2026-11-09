import { useState } from "react";
import { Link } from "react-router-dom";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import type { Booking } from "../../api/types";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { Flash } from "../../components/Flash";
import { BookingBadge } from "../../components/StatusBadge";
import { Banner, EmptyState, ErrorState, ListSkeleton, Notice, PageHeader } from "../../components/ui";
import { formatDateLong, formatMoney, formatTime, seatsLabel } from "../../lib/format";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

/** S16: the client's seat requests and their status. A pending or approved request can be cancelled before departure. */
export function MyBookings() {
  const { data, error, loading, reload } = useAsync(() => api.myBookings(), []);
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useDocumentTitle("My bookings");

  async function cancel() {
    if (!cancelling) return;
    setBusy(true);
    setProblem(null);
    try {
      await api.cancelBooking(cancelling.id);
      setNotice("Request cancelled.");
      reload();
    } catch (e) {
      const err = toApiError(e);
      setProblem(err.status === 0 ? "Cannot reach the server. Try again." : err.message);
    } finally {
      setCancelling(null);
      setBusy(false);
    }
  }

  const canCancel = (b: Booking) =>
    (b.status === "pending" || b.status === "approved") && new Date(b.flight.departureAt).getTime() > Date.now();

  return (
    <div className="page narrow-wide stack">
      <PageHeader title="My bookings" />
      {notice ? <Notice>{notice}</Notice> : <Flash />}
      {problem && <Banner tone="danger" role="alert">{problem}</Banner>}

      {loading && !data ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data?.length ? (
        <EmptyState action={<Link to="/search" className="btn btn-primary">Search a flight</Link>}>
          You have not requested any seat yet.
        </EmptyState>
      ) : (
        <div className="stack">
          {data.map((b) => (
            <article key={b.id} className="card stack-sm">
              <div className="row between wrap">
                <p className="bc-title">
                  <Link to={`/flights/${b.flight.id}`}>
                    <strong>
                      {b.flight.departureCode} <span aria-hidden="true">&rarr;</span>
                      <span className="sr-only">to</span> {b.flight.destinationCode}
                    </strong>
                  </Link>
                </p>
                <BookingBadge status={b.status} />
              </div>
              <dl className="kv">
                <div>
                  <dt>Departure</dt>
                  <dd>
                    {formatDateLong(b.flight.departureAt)} · {formatTime(b.flight.departureAt)}
                  </dd>
                </div>
                <div>
                  <dt>Seats</dt>
                  <dd>{seatsLabel(b.seats)}</dd>
                </div>
                <div>
                  <dt>Total</dt>
                  <dd>{formatMoney(b.total)}</dd>
                </div>
              </dl>
              {canCancel(b) && (
                <div className="card-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setCancelling(b)}>
                    Cancel request
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={cancelling !== null}
        title="Cancel this request?"
        confirmLabel="Cancel request"
        cancelLabel="Go back"
        danger
        busy={busy}
        onConfirm={cancel}
        onCancel={() => setCancelling(null)}
      >
        {cancelling && (
          <p>
            {seatsLabel(cancelling.seats)} on {cancelling.flight.departureCode} to {cancelling.flight.destinationCode}.
            {cancelling.status === "approved" ? " Your seats go back to the flight." : ""}
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
