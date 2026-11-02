import { useState } from "react";
import { Link } from "react-router-dom";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import type { Booking } from "../../api/types";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { HoldTimer } from "../../components/HoldTimer";
import { BookingBadge, RefundBadge } from "../../components/StatusBadge";
import { Banner, EmptyState, ErrorState, ListSkeleton, Notice, PageHeader } from "../../components/ui";
import { formatDate, formatMoney, formatTime, seatsLabel } from "../../lib/format";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

type Tab = "upcoming" | "past";

const isPast = (b: Booking) => new Date(b.flight.departureAt).getTime() <= Date.now() || b.flight.status === "completed";

/** S16 and S17: the client's bookings, with booking status and refund status on separate lines (FR14). */
export function MyBookings() {
  const [tab, setTab] = useState<Tab>("upcoming");
  const [target, setTarget] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const { data, error, loading, reload } = useAsync(() => api.bookings(), []);
  useDocumentTitle("My bookings");

  const list = (data ?? []).filter((b) => (tab === "past" ? isPast(b) : !isPast(b)));

  async function cancel() {
    if (!target || busy) return; // the button is disabled after the first press: one refund only (FR14)
    setBusy(true);
    setCancelError(null);
    try {
      const updated = await api.cancelBooking(target.id);
      setNotice(
        updated.refundAmount
          ? `Booking cancelled. Refund: ${formatMoney(updated.refundAmount)}.`
          : "Booking cancelled.",
      );
      setTarget(null);
      reload();
    } catch (e) {
      const err = toApiError(e);
      setCancelError(err.status === 0 ? "Cannot reach the server. Try again." : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page narrow-wide stack">
      <PageHeader title="My bookings" />
      {notice && <Notice>{notice}</Notice>}

      <div className="segmented" role="group" aria-label="Show">
        {(["upcoming", "past"] as const).map((t) => (
          <button key={t} type="button" className="seg" aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t === "upcoming" ? "Upcoming" : "Past"}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState action={tab === "upcoming" ? <Link to="/search" className="btn btn-primary">Search flights</Link> : undefined}>
          {tab === "upcoming" ? "No booking yet." : "No past booking."}
        </EmptyState>
      ) : (
        <div className="stack">
          {list.map((b) => (
            <BookingCard key={b.id} booking={b} onCancel={() => { setCancelError(null); setTarget(b); }} onExpire={reload} />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={target !== null}
        title="Cancel this booking?"
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        danger
        busy={busy}
        onConfirm={cancel}
        onCancel={() => setTarget(null)}
      >
        {target && (
          <>
            <p>
              <strong>
                {target.flight.departure.code} &rarr; {target.flight.destination.code}
              </strong>{" "}
              · {formatDate(target.flight.departureAt)} · {seatsLabel(target.seats)}
            </p>
            {/* The refund rule is still open (docs/ideas.md): the server decides the amount. */}
            <p>Refund: the amount is calculated by the server from the cancellation rules, and shown once you cancel.</p>
            <p>Your seats go back to other clients. You cannot undo this.</p>
            {cancelError && <Banner tone="danger" role="alert">{cancelError}</Banner>}
          </>
        )}
      </ConfirmDialog>
    </div>
  );
}

function BookingCard({ booking: b, onCancel, onExpire }: { booking: Booking; onCancel: () => void; onExpire: () => void }) {
  const f = b.flight;
  const departed = new Date(f.departureAt).getTime() <= Date.now();
  const byPilot = b.status === "cancelled" && (b.cancelledBy === "pilot" || f.status === "cancelled");

  return (
    <article className="card booking-card stack-sm" aria-label={`${f.departure.code} to ${f.destination.code}, ${formatDate(f.departureAt)}`}>
      <p className="bc-title">
        <strong>
          {f.departure.code} &rarr; {f.destination.code}
        </strong>{" "}
        · {formatDate(f.departureAt)}, {formatTime(f.departureAt)}
      </p>
      <p>
        {seatsLabel(b.seats)} · {formatMoney(b.total)}
      </p>
      <div className="status-lines">
        <p>
          <span className="sr-only">Booking status: </span>
          <BookingBadge status={b.status} />
        </p>
        <p>
          <RefundBadge status={b.refundStatus} />
        </p>
      </div>
      {byPilot && (
        <p className="muted">
          Cancelled by the pilot.{b.refundAmount ? ` You are refunded ${formatMoney(b.refundAmount)} in full.` : " You are refunded in full."}
        </p>
      )}
      {b.status === "held" && <HoldTimer expiresAt={b.holdExpiresAt} compact onExpire={onExpire} />}
      <div className="card-actions">
        {b.status === "held" && (
          <Link to={`/bookings/${b.id}/pay`} className="btn btn-primary">
            Pay now
          </Link>
        )}
        {b.status === "confirmed" && !departed && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
