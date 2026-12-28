import { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';

export default function ProfilePanel({ user, onSelectRepoUrl }) {
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });
  const [deletingId, setDeletingId] = useState(null);

  async function loadProfile() {
    setState({ status: 'loading', data: null, error: '' });
    try {
      const res = await apiFetch('/api/profile');
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not load your profile.');
      }
      setState({ status: 'ready', data: payload, error: '' });
    } catch (err) {
      setState({
        status: 'error',
        data: null,
        error: err.message || 'Could not load your profile.',
      });
    }
  }

  useEffect(() => {
    loadProfile();
  }, [user?.id]);

  async function handleDeleteProject(projectId) {
    setDeletingId(projectId);
    try {
      const res = await apiFetch(`/api/profile/projects/${projectId}`, {
        method: 'DELETE',
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not delete project.');
      }
      await loadProfile();
    } catch (err) {
      setState((prev) => ({
        ...prev,
        error: err.message || 'Could not delete project.',
      }));
    } finally {
      setDeletingId(null);
    }
  }

  if (state.status === 'loading') {
    return <p className="state-message state-loading">Loading your profile...</p>;
  }

  if (state.status === 'error') {
    return (
      <div>
        <p className="state-message state-error" role="alert">
          {state.error}
        </p>
        <button type="button" className="status-link" onClick={loadProfile}>
          Try again
        </button>
      </div>
    );
  }

  const { projects = [], vivaHistory = [], weakTopics = [] } = state.data || {};

  return (
    <div className="profile">
      <section className="section">
        <h2 className="section-title">My projects</h2>
        {projects.length === 0 ? (
          <p className="state-message state-empty">
            No saved projects yet. Analyze a public GitHub repository while signed in to see it here.
          </p>
        ) : (
          <ul className="list">
            {projects.map((p) => (
              <li key={p.id} className="list-item">
                <div className="item-head">
                  <strong>
                    {p.owner}/{p.repo}
                  </strong>
                  <div className="viva-actions">
                    <button
                      type="button"
                      className="status-link"
                      onClick={() => onSelectRepoUrl(p.repo_url)}
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      className="status-link status-danger"
                      disabled={deletingId === p.id}
                      onClick={() => handleDeleteProject(p.id)}
                    >
                      {deletingId === p.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
                <p className="item-desc">
                  Branch <code>{p.default_branch}</code> · commit{' '}
                  <code>{p.commit_sha.slice(0, 7)}</code>
                </p>
                {p.analysis_json?.summary && (
                  <p className="item-desc">{p.analysis_json.summary}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="section">
        <h2 className="section-title">Weak topics across vivas</h2>
        {weakTopics.length === 0 ? (
          <p className="state-message state-empty">
            No weak topics recorded yet. Complete a viva to track topics to revise.
          </p>
        ) : (
          <ul className="plain-list">
            {weakTopics.map((item) => (
              <li key={item.topic}>
                {item.topic} ({item.count} {item.count === 1 ? 'time' : 'times'})
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="section">
        <h2 className="section-title">Viva history</h2>
        {vivaHistory.length === 0 ? (
          <p className="state-message state-empty">No viva sessions yet.</p>
        ) : (
          <ul className="list">
            {vivaHistory.map((v) => (
              <li key={v.id} className="list-item">
                <div className="item-head">
                  <strong>
                    {v.owner}/{v.repo}
                  </strong>
                  <span className="item-desc">
                    {v.status === 'completed' ? 'Completed' : 'In progress'} ·{' '}
                    {new Date(v.created_at).toLocaleDateString()}
                  </span>
                </div>
                {v.final_report && (
                  <p className="item-desc">
                    Strong: {v.final_report.strongTopics?.length || 0} · Weak:{' '}
                    {v.final_report.weakTopics?.length || 0}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
