import { useState } from 'react';
import { apiFetch } from '../api.js';

export default function ImprovementsPanel({ plan: initialPlan, onExit, onPlanTasks }) {
  const [plan, setPlan] = useState(initialPlan);
  const [loading, setLoading] = useState(false);
  const [recheckNotice, setRecheckNotice] = useState('');
  const [error, setError] = useState('');
  const [disputeIndex, setDisputeIndex] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [expandedIndex, setExpandedIndex] = useState(0);

  const items = plan?.improvements || [];
  const disputedMap = new Map((plan?.disputed_items || []).map((d) => [d.itemIndex, d]));

  async function handleRecheck() {
    setLoading(true);
    setError('');
    setRecheckNotice('');
    try {
      const res = await apiFetch(`/api/improvements/${plan.id}/recheck`, {
        method: 'POST',
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not recheck latest code.');
      }
      setPlan(payload.plan);
      setRecheckNotice(
        payload.changed
          ? `Updated from new commit ${payload.latestCommitSha.slice(0, 7)}.`
          : `Checked latest code at commit ${payload.latestCommitSha.slice(0, 7)} (no new commits).`
      );
    } catch (err) {
      setError(err.message || 'Could not recheck latest code.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDisagree(idx) {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/api/improvements/${plan.id}/disagree`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemIndex: idx,
          reason: disputeReason.trim(),
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not save feedback.');
      }
      setPlan(payload.plan);
      setDisputeIndex(null);
      setDisputeReason('');
    } catch (err) {
      setError(err.message || 'Could not save feedback.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="viva">
      <div className="viva-header">
        <div>
          <p className="viva-kicker">
            Improvements · {plan.owner}/{plan.repo} · commit{' '}
            <code>{plan.commit_sha.slice(0, 7)}</code>
          </p>
          <h2 className="section-title">What to improve next (max 3)</h2>
        </div>
        <div className="viva-actions">
          <button
            type="button"
            className="button-secondary"
            disabled={loading}
            onClick={handleRecheck}
          >
            {loading ? 'Checking...' : 'Check again'}
          </button>
          <button type="button" className="status-link" onClick={onExit}>
            Back to analysis
          </button>
        </div>
      </div>

      {recheckNotice && <p className="state-message state-loading">{recheckNotice}</p>}
      {error && (
        <p className="state-message state-error" role="alert">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <p className="state-message state-empty">No improvements returned for this repository.</p>
      ) : (
        <div className="improvement-list">
          {items.map((item, idx) => {
            const dispute = disputedMap.get(idx);
            const isOpen = expandedIndex === idx;
            return (
              <div key={idx} className="improvement-item d-card">
                <button
                  type="button"
                  className="d-disclosure-btn"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedIndex(isOpen ? null : idx)}
                >
                  <div className="item-head" style={{ margin: 0, flex: 1 }}>
                    <strong>
                      {idx + 1}. {item.problem}
                    </strong>
                    <code className="file-tag">{item.file}</code>
                  </div>
                  <span style={{ marginLeft: '0.75rem', fontSize: '0.85rem' }}>
                    {isOpen ? 'Hide' : 'Details'}
                  </span>
                </button>

                {isOpen && (
                  <>
                    <p className="item-desc">
                      <strong>Why it matters:</strong> {item.whyItMatters}
                    </p>

                    <div className="improvement-block">
                      <p className="label">Steps to fix (without giving away the whole solution)</p>
                      <ol className="plain-list">
                        {(item.steps || []).map((step, sIdx) => (
                          <li key={sIdx}>{step}</li>
                        ))}
                      </ol>
                    </div>

                    <div className="improvement-block">
                      <p className="label">Free resource</p>
                      <p className="item-desc">
                        <a href={item.resource.url} target="_blank" rel="noreferrer">
                          {item.resource.title}
                        </a>
                      </p>
                      <p className="item-desc">
                        <strong>What to do with it:</strong> {item.resourceAction}
                      </p>
                    </div>

                    <div className="improvement-block">
                      <p className="label">Check your understanding</p>
                      <p className="item-desc">{item.followUpQuestion}</p>
                    </div>

                    <div className="viva-actions">
                      {onPlanTasks && (
                        <button
                          type="button"
                          className="d-btn-primary"
                          disabled={loading}
                          onClick={() =>
                            onPlanTasks({
                              owner: plan.owner,
                              repo: plan.repo,
                              improvement: item,
                            })
                          }
                        >
                          Plan daily tasks
                        </button>
                      )}
                      {dispute ? (
                        <span className="disputed-note">Marked as wrong: {dispute.reason}</span>
                      ) : (
                        <button
                          type="button"
                          className="d-btn-secondary"
                          disabled={loading}
                          onClick={() => {
                            setDisputeIndex(disputeIndex === idx ? null : idx);
                            setDisputeReason('');
                          }}
                        >
                          This is wrong
                        </button>
                      )}
                    </div>

                    {disputeIndex === idx && (
                      <div className="viva-followup">
                        <label className="label" htmlFor={`imp-dispute-${idx}`}>
                          What is wrong about this suggestion? (optional)
                        </label>
                        <input
                          id={`imp-dispute-${idx}`}
                          className="input"
                          type="text"
                          value={disputeReason}
                          onChange={(e) => setDisputeReason(e.target.value)}
                          placeholder="For example: That edge case is already handled in another file."
                        />
                        <div className="viva-actions">
                          <button
                            type="button"
                            className="d-btn-primary"
                            disabled={loading}
                            onClick={() => handleDisagree(idx)}
                          >
                            Save feedback
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
