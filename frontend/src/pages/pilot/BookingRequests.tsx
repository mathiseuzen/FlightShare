import { useState } from "react";
import { Link } from "react-router-dom";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import type { Booking, BookingStatus } from "../../api/types";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { BookingBadge } from "../../components/StatusBadge";
import { Banner, EmptyState, ErrorState, ListSkeleton, Notice, PageHeader } from "../../components/ui";
import { formatDateLong, formatMoney, formatTime, seatsLabel } from "../../lib/format";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

const TABS: { value: BookingStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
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
    }
  }

  const count = data?.length ?? 0;

  return (
    <div className="page narrow-wide stack">
      <PageHeader title="Seat requests" subtitle={status === "pending" && !loading && !error ? `Pending: ${count}` : undefined} />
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
        <EmptyState>{status === "pending" ? "No request waiting for you." : "No request in this list."}</EmptyState>
      ) : (
        <div className="stack">
          {(data ?? []).map((b) => (
            <article key={b.id} className="card stack-sm">
              <div className="row between wrap">
                <p className="bc-title">
                  <strong>{b.client?.name}</strong> ·{" "}
                  <Link to={`/flights/${b.flight.id}`}>
                    {b.flight.departureCode} <span aria-hidden="true">&rarr;</span>
                    <span className="sr-only">to</span> {b.flight.destinationCode}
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
              {b.status === "pending" && (
                <div className="card-actions">
                  <button type="button" className="btn btn-primary" onClick={() => setPending({ booking: b, decision: "approve" })}>
                    Approve
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setPending({ booking: b, decision: "reject" })}>
                    Reject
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
