import { useState } from "react";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import { Banner, EmptyState, ErrorState, ListSkeleton, Notice, PageHeader, Spinner } from "../../components/ui";
import { formatDateTime, formatMoney } from "../../lib/format";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

/** S31: failed refunds (FR14). Retry reuses the same idempotency key on the server, so a refund is never paid twice. */
export function AdminRefunds() {
  const { data, error, loading, reload } = useAsync(() => api.refundAlerts(), []);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useDocumentTitle("Refund alerts");

  async function retry(id: number, bookingId: number) {
    if (busyId !== null) return;
    setBusyId(id);
    setProblem(null);
    try {
      await api.retryRefund(id);
      setNotice(`Refund for booking #${bookingId} sent again.`);
      reload();
    } catch (e) {
      const err = toApiError(e);
      setProblem(err.status === 0 ? "Cannot reach the server. Try again." : err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="page narrow-wide stack">
      <PageHeader title="Failed refunds" />
      {notice && <Notice>{notice}</Notice>}
      {problem && <Banner tone="danger" role="alert">{problem}</Banner>}

      {loading && !data ? (
        <ListSkeleton count={2} />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (data ?? []).length === 0 ? (
        <EmptyState>No failed refund. Everything is paid back.</EmptyState>
      ) : (
        <div className="stack">
          {(data ?? []).map((a) => (
            <article key={a.id} className="card stack-sm">
              <p className="bc-title">
                <strong>Booking #{a.bookingId}</strong> · {formatMoney(a.amount)}
              </p>
              <p className="muted">
                Failed {formatDateTime(a.failedAt)} · {a.retries} {a.retries === 1 ? "retry" : "retries"}
              </p>
              <div className="card-actions">
                <button type="button" className="btn btn-secondary" onClick={() => retry(a.id, a.bookingId)} disabled={busyId !== null}>
                  {busyId === a.id && <Spinner label="Retrying" />} Retry now
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
