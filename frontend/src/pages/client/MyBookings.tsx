import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import type { Booking, BookingStatus } from "../../api/types";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { Flash } from "../../components/Flash";
import { BookingBadge } from "../../components/StatusBadge";
import { Banner, EmptyState, ErrorState, Icon, ListSkeleton, Notice, PageHeader } from "../../components/ui";
import { formatDateLong, formatMoney, formatTime, seatsLabel } from "../../lib/format";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

// Tabs like the pilot's Seat requests page: cancelled and rejected requests leave the active list.
const TABS: { value: "active" | "rejected" | "cancelled"; label: string; statuses: BookingStatus[] }[] = [
  { value: "active", label: "Active", statuses: ["pending", "approved", "paid"] },
  { value: "rejected", label: "Rejected", statuses: ["rejected"] },
  { value: "cancelled", label: "Cancelled", statuses: ["cancelled"] },
];

/** S16: the client's seat requests, payment (FR9) and cancellation (FR10). */
export function MyBookings() {
  const { data: all, error, loading, reload } = useAsync(() => api.myBookings(), []);
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("active");
  const data = all?.filter((b) => TABS.find((t) => t.value === tab)!.statuses.includes(b.status));
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // Stripe sends the client back here with ?payment=success or ?payment=cancelled.
  const [params, setParams] = useSearchParams();
  const returned = params.get("payment");
  const returnedBooking = Number(params.get("booking"));

  // Back from Stripe: ask Stripe directly whether the payment went through, then refresh the list.
  useEffect(() => {
    if (returned !== "success" || !Number.isInteger(returnedBooking)) return;
    api
      .syncPayment(returnedBooking)
      .then((b) => {
        if (b.status === "paid") setNotice("Payment received. Your seats are confirmed.");
      })
      .catch(() => setProblem("We could not confirm the payment yet. Refresh the page in a moment."))
      .finally(() => {
        setParams({});
        reload();
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returned, returnedBooking]);

  useDocumentTitle("My bookings");

  async function pay(b: Booking) {
    setPaying(b.id);
    setProblem(null);
    try {
      const { url } = await api.startPayment(b.id);
      window.location.assign(url); // Stripe's hosted payment page (test mode)
    } catch (e) {
      const err = toApiError(e);
      setProblem(err.status === 0 ? "Cannot reach the server. Try again." : err.message);
      setPaying(null);
    }
  }

  async function cancel() {
    if (!cancelling) return;
    setBusy(true);
    setProblem(null);
    try {
      const updated = await api.cancelBooking(cancelling.id);
      setNotice(updated.refundStatus === "refunded" ? "Request cancelled. You will be refunded in full." : "Request cancelled.");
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
    (b.status === "pending" || b.status === "approved" || b.status === "paid") && new Date(b.flight.departureAt).getTime() > Date.now();
  const canPay = (b: Booking) => b.status === "approved" && new Date(b.flight.departureAt).getTime() > Date.now();

  return (
    <div className="page narrow-wide stack">
      <PageHeader
        title="My bookings"
        subtitle="Your seat requests and what the pilot decided."
        action={
          <Link to="/search" className="btn btn-secondary btn-sm hide-phone">
            <Icon name="search" /> Search a flight
          </Link>
        }
      />
      {returned === "cancelled" && !notice && <Notice>Payment cancelled. Your request is still approved: you can pay again.</Notice>}
      {notice ? <Notice>{notice}</Notice> : <Flash />}
      <div className="segmented" role="group" aria-label="Show bookings">
        {TABS.map((t) => (
          <button key={t.value} type="button" className="seg" aria-pressed={tab === t.value} onClick={() => { setTab(t.value); setNotice(null); }}>
            {t.label}
            {all && <span className="num"> ({all.filter((b) => t.statuses.includes(b.status)).length})</span>}
          </button>
        ))}
      </div>
      {problem && <Banner tone="danger" role="alert">{problem}</Banner>}

      {loading && !data ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data?.length ? (
        <EmptyState icon="ticket" title={tab === "active" ? "No booking yet" : `No ${tab} request`} action={tab === "active" ? <Link to="/search" className="btn btn-primary">Search a flight</Link> : undefined}>
          {tab === "active" ? "You have not requested any seat yet." : "Nothing in this list."}
        </EmptyState>
      ) : (
        <div className="stack">
          {data.map((b) => (
            <article key={b.id} className="card list-card">
              <div className="lc-head">
                <p className="lc-title">
                  <Link to={`/flights/${b.flight.id}`} className="route-link">
                      <span className="code">{b.flight.departureCode}</span> <Icon name="arrowRight" size={16} />
                      <span className="sr-only">to</span> <span className="code">{b.flight.destinationCode}</span>
                    </Link>
                </p>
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
              {(canPay(b) || canCancel(b)) && (
                <div className="card-actions">
                  {canPay(b) && (
                    <button type="button" className="btn btn-primary" disabled={paying !== null} aria-busy={paying === b.id} onClick={() => pay(b)}>
                      <Icon name="ticket" /> {paying === b.id ? "Opening payment…" : `Pay ${formatMoney(b.total)}`}
                    </button>
                  )}
                  {canCancel(b) && (
                    <button type="button" className="btn btn-ghost-danger btn-sm" onClick={() => setCancelling(b)}>
                      <Icon name="x" /> Cancel request
                    </button>
                  )}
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
            {cancelling.status === "paid"
              ? " You will be refunded in full."
              : cancelling.status === "approved"
                ? " Your seats go back to the flight."
                : ""}
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
