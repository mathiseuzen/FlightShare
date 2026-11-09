import { useState } from "react";
import { toApiError } from "../../api/client";
import { api } from "../../api/endpoints";
import type { AdminPilot, LicenceStatus } from "../../api/types";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { LicenceBadge } from "../../components/StatusBadge";
import { Banner, EmptyState, ErrorState, Icon, ListSkeleton, Notice, PageHeader } from "../../components/ui";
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
      <PageHeader
        title="Licence checks"
        subtitle={status === "pending" && !loading && !error ? `${count} waiting for a check` : "Pilots can publish flights once their licence is verified."}
      />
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
        <EmptyState icon="shield" title={status === "pending" ? "All caught up" : "Nothing here"}>
          {status === "pending" ? "No licence waiting for a check." : "No pilot in this list."}
        </EmptyState>
      ) : (
        <div className="stack">
          {(data ?? []).map((p) => (
            <article key={p.id} className="card list-card">
              <div className="lc-head">
                <div className="lc-person">
                  <span className="avatar" aria-hidden="true">
                    {p.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="lc-title">{p.name}</p>
                    <p className="lc-sub">Pilot</p>
                  </div>
                </div>
                <LicenceBadge status={p.licenceStatus} />
              </div>
              <dl className="facts">
                <div>
                  <dt>
                    <Icon name="mail" size={16} /> Email
                  </dt>
                  <dd className="wrap-any">{p.email}</dd>
                </div>
                <div>
                  <dt>
                    <Icon name="idCard" size={16} /> Licence
                  </dt>
                  <dd>
                    <span className="num">{p.licenceNumber}</span> ({p.licenceType})
                  </dd>
                </div>
                <div>
                  <dt>
                    <Icon name="calendar" size={16} /> Expires
                  </dt>
                  <dd className="num">
                    {formatDateShort(p.licenceExpiresAt)} {new Date(p.licenceExpiresAt).getFullYear()}
                  </dd>
                </div>
              </dl>
              <div className="card-actions">
                {p.licenceStatus !== "verified" && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setPending({ pilot: p, decision: "verified" })}>
                    <Icon name="check" /> Approve
                  </button>
                )}
                {p.licenceStatus !== "refused" && (
                  <button type="button" className="btn btn-ghost-danger btn-sm" onClick={() => setPending({ pilot: p, decision: "refused" })}>
                    <Icon name="x" /> Reject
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
