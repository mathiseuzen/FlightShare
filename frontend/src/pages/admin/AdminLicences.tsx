import { useState } from "react";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import type { AdminPilot, LicenceStatus } from "../../api/types";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { LicenceBadge } from "../../components/StatusBadge";
import { Banner, EmptyState, ErrorState, ListSkeleton, Notice, PageHeader } from "../../components/ui";
import { formatDateShort } from "../../lib/format";
import { useAsync, useDocumentTitle } from "../../lib/hooks";

const TABS: { value: LicenceStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "verified", label: "Verified" },
  { value: "refused", label: "Rejected" },
];

/** S30: manual licence check by an admin (FR1). */
export function AdminLicences() {
  const [status, setStatus] = useState<LicenceStatus>("pending");
  const { data, error, loading, reload } = useAsync(() => api.adminPilots(status), [status]);
  const [pending, setPending] = useState<{ pilot: AdminPilot; decision: "verified" | "refused" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useDocumentTitle("Licence checks");

  async function decide() {
    if (!pending) return;
    setBusy(true);
    setProblem(null);
    try {
      await api.decideLicence(pending.pilot.id, pending.decision);
      setNotice(`${pending.pilot.name}: licence ${pending.decision === "verified" ? "approved" : "rejected"}.`);
      setPending(null);
      reload();
    } catch (e) {
      const err = toApiError(e);
      setProblem(err.status === 0 ? "Cannot reach the server. Try again." : err.message);
      setPending(null);
    } finally {
      setBusy(false);
    }
  }

  const count = data?.length ?? 0;

  return (
    <div className="page narrow-wide stack">
      <PageHeader title="Licence checks" subtitle={status === "pending" && !loading && !error ? `Pending: ${count}` : undefined} />
      {notice && <Notice>{notice}</Notice>}
      {problem && <Banner tone="danger" role="alert">{problem}</Banner>}

      <div className="segmented" role="group" aria-label="Show pilots with licence">
        {TABS.map((t) => (
          <button key={t.value} type="button" className="seg" aria-pressed={status === t.value} onClick={() => { setStatus(t.value); setNotice(null); }}>
            {t.label}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : count === 0 ? (
        <EmptyState>{status === "pending" ? "No licence waiting for a check." : "No pilot in this list."}</EmptyState>
      ) : (
        <div className="stack">
          {(data ?? []).map((p) => (
            <article key={p.id} className="card stack-sm">
              <div className="row between wrap">
                <p className="bc-title">
                  <strong>{p.name}</strong> · Pilot
                </p>
                <LicenceBadge status={p.licenceStatus} />
              </div>
              <dl className="kv">
                <div>
                  <dt>Email</dt>
                  <dd>{p.email}</dd>
                </div>
                <div>
                  <dt>Licence</dt>
                  <dd>
                    {p.licenceNumber} ({p.licenceType})
                  </dd>
                </div>
                <div>
                  <dt>Expires</dt>
                  <dd>{formatDateShort(p.licenceExpiresAt)} {new Date(p.licenceExpiresAt).getFullYear()}</dd>
                </div>
              </dl>
              <div className="card-actions">
                {p.licenceStatus !== "verified" && (
                  <button type="button" className="btn btn-primary" onClick={() => setPending({ pilot: p, decision: "verified" })}>
                    Approve
                  </button>
                )}
                {p.licenceStatus !== "refused" && (
                  <button type="button" className="btn btn-secondary" onClick={() => setPending({ pilot: p, decision: "refused" })}>
                    Reject
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={pending?.decision === "verified" ? "Approve this licence?" : "Reject this licence?"}
        confirmLabel={pending?.decision === "verified" ? "Approve" : "Reject"}
        cancelLabel="Go back"
        danger={pending?.decision === "refused"}
        busy={busy}
        onConfirm={decide}
        onCancel={() => setPending(null)}
      >
        {pending && (
          <p>
            {pending.pilot.name}, licence {pending.pilot.licenceNumber}.{" "}
            {pending.decision === "verified" ? "The pilot will be able to publish flights." : "The pilot will not be able to publish flights."}
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
