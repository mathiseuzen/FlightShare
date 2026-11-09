import { useState } from "react";
import { Link } from "react-router-dom";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import type { Booking, BookingStatus } from "../../api/types";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { BookingBadge } from "../../components/StatusBadge";
import { Banner, EmptyState, ErrorState, Icon, ListSkeleton, Notice, PageHeader } from "../../components/ui";
import { formatDateLong, formatMoney, formatTime, seatsLabel } from "../../lib/format";
import { useAsync, useDocumentTitle } from "../../lib/hooks";
import { REQUESTS_CHANGED } from "../../lib/nav";

const TABS: { value: BookingStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "paid", label: "Paid" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

/** Seat requests on the pilot's flights. Approval is refused by the server when the flight has too few seats left. */
export function BookingRequests() {
  const [status, setStatus] = useState<BookingStatus>("pending");
  const { data, error, loading, reload } = useAsync(() => api.pilotBookings(status), [status]);
  const [pending, setPending] = useState<{ booking: Booking; decision: "approve" | "reject" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useDocumentTitle("Seat requests");

  async function decide() {
    if (!pending) return;
    setBusy(true);
    setProblem(null);
    setNotice(null);
    try {
      await api.decideBooking(pending.booking.id, pending.decision);
      setNotice(`${pending.booking.client?.name ?? "Request"}: ${pending.decision === "approve" ? "approved" : "rejected"}.`);
    } catch (e) {
      const err = toApiError(e);
      setProblem(err.status === 0 ? "Cannot reach the server. Try again." : err.message);
    } finally {
      setPending(null);
      setBusy(false);
      reload();
      window.dispatchEvent(new Event(REQUESTS_CHANGED));
    }
  }

  const count = data?.length ?? 0;

  return (
    <div className="page narrow-wide stack">
      <PageHeader
        title="Seat requests"
        subtitle={status === "pending" && !loading && !error ? `${count} waiting for your answer` : "Requests on your flights."}
      />
      {notice && <Notice>{notice}</Notice>}
      {problem && <Banner tone="danger" role="alert">{problem}</Banner>}

      <div className="segmented" role="group" aria-label="Show requests">
        {TABS.map((t) => (
          <button key={t.value} type="button" className="seg" aria-pressed={status === t.value} onClick={() => { setStatus(t.value); setNotice(null); setProblem(null); }}>
            {t.label}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : count === 0 ? (
        <EmptyState icon="inbox" title={status === "pending" ? "All caught up" : "Nothing here"}>
          {status === "pending" ? "No request waiting for you." : "No request in this list."}
        </EmptyState>
      ) : (
        <div className="stack">
          {(data ?? []).map((b) => (
            <article key={b.id} className="card list-card">
              <div className="lc-head">
                <div className="lc-person">
                  <span className="avatar" aria-hidden="true">
                    {(b.client?.name ?? "?").trim().charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="lc-title">{b.client?.name}</p>
                    <Link to={`/flights/${b.flight.id}`} className="route-link">
                      <span className="code">{b.flight.departureCode}</span> <Icon name="arrowRight" size={16} />
                      <span className="sr-only">to</span> <span className="code">{b.flight.destinationCode}</span>
                    </Link>
                  </div>
                </div>
                <BookingBadge status={b.status} />
              </div>
              <dl className="facts">
                <div>
                  <dt>
                    <Icon name="calendar" size={16} /> Departure
                  </dt>
                  <dd>
                    {formatDateLong(b.flight.departureAt)} · <span className="num">{formatTime(b.flight.departureAt)}</span>
                  </dd>
                </div>
                <div>
                  <dt>
                    <Icon name="users" size={16} /> Seats
                  </dt>
                  <dd className="num">{b.seatNumbers.length > 0 ? `Seats ${b.seatNumbers.join(", ")}` : seatsLabel(b.seats)}</dd>
                </div>
                <div>
                  <dt>Total</dt>
                  <dd className="num">{formatMoney(b.total)}</dd>
                </div>
              </dl>
              {b.status === "pending" && (
                <div className="card-actions">
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setPending({ booking: b, decision: "approve" })}>
                    <Icon name="check" /> Approve
                  </button>
                  <button type="button" className="btn btn-ghost-danger btn-sm" onClick={() => setPending({ booking: b, decision: "reject" })}>
                    <Icon name="x" /> Reject
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={pending?.decision === "approve" ? "Approve this request?" : "Reject this request?"}
        confirmLabel={pending?.decision === "approve" ? "Approve" : "Reject"}
        cancelLabel="Go back"
        danger={pending?.decision === "reject"}
        busy={busy}
        onConfirm={decide}
        onCancel={() => setPending(null)}
      >
        {pending && (
          <p>
            {pending.booking.client?.name}, {seatsLabel(pending.booking.seats)} on {pending.booking.flight.departureCode} to{" "}
            {pending.booking.flight.destinationCode}.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
