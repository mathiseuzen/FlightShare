import { CardElement, Elements, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ApiError, toApiError } from "../../api/client";
import { api, mockCard } from "../../api/endpoints";
import type { Booking, PaymentSession } from "../../api/types";
import { ErrorSummary, TextField, type FormIssue } from "../../components/forms";
import { HoldTimer } from "../../components/HoldTimer";
import { BackLink, Banner, ErrorState, ListSkeleton, Spinner, TestModeBanner } from "../../components/ui";
import { formatDate, formatMoney, formatTime, seatsLabel } from "../../lib/format";
import { useAsync, useDocumentTitle, useOnline } from "../../lib/hooks";

const STRIPE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
const stripePromise = STRIPE_KEY ? loadStripe(STRIPE_KEY) : null;

interface PayResult {
  /** The payment went through (the booking is confirmed once the server has captured it). */
  paid: boolean;
  /** Every try failed or the hold ended: the seats are released. */
  ended?: boolean;
  attemptsLeft?: number;
  message?: string;
}

async function findBooking(id: number): Promise<Booking> {
  const list = await api.bookings();
  const b = list.find((x) => x.id === id);
  if (!b) throw new ApiError(404, "BOOKING_NOT_FOUND", "This booking does not exist.");
  return b;
}

/** S13: hold timer, card form, retries (FR9, FR11, FR12, FR13). Card data never reaches our server (NFR3). */
export function Payment() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const online = useOnline();
  const { data: booking, error, loading, reload } = useAsync(() => findBooking(id), [id]);
  const [session, setSession] = useState<PaymentSession | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [releasing, setReleasing] = useState(false);
  const asked = useRef(false);
  useDocumentTitle("Payment");

  // Move on when the booking is not payable any more.
  useEffect(() => {
    if (!booking) return;
    if (booking.status === "confirmed") navigate(`/bookings/${id}/confirmed`, { replace: true });
    else if (booking.status === "expired") navigate(`/bookings/${id}/ended?reason=${booking.paymentAttemptsLeft <= 0 ? "failed" : "expired"}`, { replace: true });
    else if (booking.status === "cancelled") navigate("/bookings", { replace: true });
  }, [booking, id, navigate]);

  // Ask the server for the payment (Stripe authorization, no capture) once the hold is known.
  useEffect(() => {
    if (!booking || booking.status !== "held" || asked.current) return;
    asked.current = true;
    setAttemptsLeft(booking.paymentAttemptsLeft);
    api.createPayment(id).then(
      (s) => {
        setSession(s);
        setAttemptsLeft(s.attemptsLeft);
      },
      (e: unknown) => {
        const err = toApiError(e);
        if (err.status === 409) reload(); // the hold ended meanwhile
        else setSessionError(err.status === 0 ? "Cannot reach the server. Try again." : err.message);
      },
    );
  }, [booking, id, reload]);

  const onResult = useCallback(
    (r: PayResult) => {
      if (r.paid) {
        navigate(`/bookings/${id}/confirmed`, { replace: true });
      } else if (r.ended) {
        navigate(`/bookings/${id}/ended?reason=failed`, { replace: true });
      } else {
        if (r.attemptsLeft !== undefined) setAttemptsLeft(r.attemptsLeft);
        setMessage(r.message ?? "Payment declined.");
      }
    },
    [id, navigate],
  );

  async function release() {
    setReleasing(true);
    try {
      await api.cancelBooking(id);
      navigate("/search", { replace: true, state: { flash: "Your seats were released. You were not charged." } });
    } catch (e) {
      setMessage(toApiError(e).message);
      setReleasing(false);
    }
  }

  if (!Number.isInteger(id) || id < 1) return <div className="page"><ErrorState error={new Error("This booking does not exist.")} /></div>;
  if (loading && !booking) return <div className="page narrow"><ListSkeleton count={1} /></div>;
  if (error || !booking) return <div className="page narrow"><ErrorState error={error} onRetry={reload} /></div>;
  if (booking.status !== "held") return <div className="page narrow"><ListSkeleton count={1} /></div>;

  const f = booking.flight;
  const useStripeForm = Boolean(stripePromise) && session !== null && !session.clientSecret.startsWith("mock_");

  return (
    <div className="page narrow stack">
      <TestModeBanner>Test mode: no real money is taken.</TestModeBanner>
      <BackLink to={`/flights/${f.id}`}>Flight</BackLink>
      <h1>Payment</h1>

      <div className="card stack">
        <HoldTimer expiresAt={booking.holdExpiresAt} onExpire={reload} />
        <p>
          <strong>
            {f.departure.code} &rarr; {f.destination.code}
          </strong>{" "}
          · {formatDate(f.departureAt)}, {formatTime(f.departureAt)}
        </p>
        <p>
          {seatsLabel(booking.seats)} · <strong>{formatMoney(booking.total)}</strong>
        </p>
      </div>

      <div className="card stack">
        <h2>Card</h2>
        {sessionError ? (
          <ErrorState error={new Error(sessionError)} onRetry={() => { asked.current = false; setSessionError(null); reload(); }} />
        ) : !session ? (
          <Spinner label="Preparing the payment" />
        ) : useStripeForm && stripePromise ? (
          <Elements stripe={stripePromise}>
            <StripeCardForm id={id} session={session} total={booking.total} attemptsLeft={attemptsLeft} disabled={!online} onResult={onResult} />
          </Elements>
        ) : (
          <MockCardForm id={id} total={booking.total} attemptsLeft={attemptsLeft} disabled={!online} onResult={onResult} />
        )}
        {message && <Banner tone="danger" role="alert">{message}{attemptsLeft !== null && attemptsLeft > 0 ? ` ${attemptsLeft} ${attemptsLeft === 1 ? "try" : "tries"} left.` : ""}</Banner>}
        <button type="button" className="btn btn-link" onClick={release} disabled={releasing}>
          Release my seats
        </button>
      </div>
    </div>
  );
}

interface CardFormProps {
  id: number;
  total: Booking["total"];
  attemptsLeft: number | null;
  disabled: boolean;
  onResult: (r: PayResult) => void;
}

/** Waits for the server to capture the payment (webhook, FR12), then reports. */
async function waitForConfirmation(id: number): Promise<PayResult> {
  for (let i = 0; i < 10; i++) {
    const b = await findBooking(id).catch(() => null);
    if (b?.status === "confirmed") return { paid: true };
    if (b?.status === "expired") return { paid: false, ended: true };
    await new Promise((r) => setTimeout(r, 1000));
  }
  return { paid: true }; // authorized; the booking list shows when it is confirmed
}

/** Stripe's hosted card field. The card number goes to Stripe, never to us (NFR3). */
function StripeCardForm({ id, session, total, attemptsLeft, disabled, onResult }: CardFormProps & { session: PaymentSession }) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const card = elements?.getElement(CardElement);
    if (!stripe || !card) return;
    setBusy(true);
    try {
      const { error, paymentIntent } = await stripe.confirmCardPayment(session.clientSecret, { payment_method: { card } });
      if (error || !paymentIntent) {
        const fresh = await findBooking(id).catch(() => null);
        const left = fresh?.paymentAttemptsLeft ?? Math.max(0, (attemptsLeft ?? 1) - 1);
        if (fresh?.status === "expired" || left <= 0) onResult({ paid: false, ended: true });
        else onResult({ paid: false, attemptsLeft: left, message: error?.message ?? "Payment declined." });
        return;
      }
      onResult(await waitForConfirmation(id));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit}>
      <div className="field">
        <span className="label">Card details</span>
        <div className="stripe-box">
          <CardElement options={{ hidePostalCode: true }} />
        </div>
      </div>
      <button type="submit" className="btn btn-primary btn-lg" disabled={busy || disabled || !stripe}>
        {busy && <Spinner label="Paying" />} Pay {formatMoney(total)}
      </button>
    </form>
  );
}

/**
 * Stand-in card form for development without a Stripe key (VITE_STRIPE_PUBLISHABLE_KEY).
 * What is typed here stays in the browser: it is checked locally and never sent anywhere.
 */
function MockCardForm({ id, total, attemptsLeft, disabled, onResult }: CardFormProps) {
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [issues, setIssues] = useState<FormIssue[]>([]);
  const [signal, setSignal] = useState(0);
  const [busy, setBusy] = useState(false);
  const issueFor = (k: string) => issues.find((i) => i.id === k)?.message ?? null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found: FormIssue[] = [];
    if (!/^\d{13,19}$/.test(number.replace(/\s/g, ""))) found.push({ id: "card-number", message: "Enter a valid card number." });
    const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(expiry.trim());
    if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) found.push({ id: "card-expiry", message: "Enter the expiry as MM/YY." });
    if (!/^\d{3,4}$/.test(cvc)) found.push({ id: "card-cvc", message: "Enter the 3 or 4 digit code." });
    setIssues(found);
    setSignal((s) => s + 1);
    if (found.length > 0) return;

    setBusy(true);
    try {
      const r = await mockCard.pay(id, number);
      if (r.outcome === "confirmed") onResult({ paid: true });
      else if (r.outcome === "expired") onResult({ paid: false, ended: true });
      else onResult({ paid: false, attemptsLeft: r.attemptsLeft, message: "Payment declined." });
    } catch (err) {
      onResult({ paid: false, attemptsLeft: attemptsLeft ?? undefined, message: toApiError(err).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <Banner tone="info">
        Simulated payment: no Stripe key is set, so this form stays in your browser. Test cards: <code>4242 4242 4242 4242</code> is accepted, <code>4000 0000 0000 0002</code> is declined.
      </Banner>
      <ErrorSummary issues={issues} signal={signal} />
      <TextField id="card-number" label="Card number" inputMode="numeric" autoComplete="cc-number" value={number} onChange={setNumber} error={issueFor("card-number")} />
      <div className="grid-2">
        <TextField id="card-expiry" label="Expiry (MM/YY)" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" value={expiry} onChange={setExpiry} error={issueFor("card-expiry")} />
        <TextField id="card-cvc" label="CVC" inputMode="numeric" autoComplete="cc-csc" maxLength={4} value={cvc} onChange={setCvc} error={issueFor("card-cvc")} />
      </div>
      <button type="submit" className="btn btn-primary btn-lg" disabled={busy || disabled}>
        {busy && <Spinner label="Paying" />} Pay {formatMoney(total)}
      </button>
    </form>
  );
}
