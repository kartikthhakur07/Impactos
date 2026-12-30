import { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';
import ReminderSettings from './planner/ReminderSettings.jsx';

export default function ProfilePanel({ user, onSelectRepoUrl, onLogout }) {
  const [activeTab, setActiveTab] = useState('settings'); // settings | profile
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });
  const [plannerMeta, setPlannerMeta] = useState({
    reminderSettings: null,
    smtpConfigured: false,
  });
  const [deletingId, setDeletingId] = useState(null);
  const [vivaMode, setVivaMode] = useState(() => {
    try {
      return localStorage.getItem('impactos_viva_mode') || 'typing';
    } catch {
      return 'typing';
    }
  });

  async function loadProfileAndSettings() {
    setState({ status: 'loading', data: null, error: '' });
    try {
      const [profileRes, plannerRes] = await Promise.all([
        apiFetch('/api/profile'),
        apiFetch('/api/planner'),
      ]);

      const profilePayload = await profileRes.json().catch(() => null);
      if (!profileRes.ok) {
        throw new Error(profilePayload?.error || 'Could not load your settings.');
      }

      const plannerPayload = plannerRes.ok
        ? await plannerRes.json().catch(() => null)
        : null;

      setState({ status: 'ready', data: profilePayload, error: '' });
      if (plannerPayload) {
        setPlannerMeta({
          reminderSettings: plannerPayload.reminderSettings || null,
          smtpConfigured: Boolean(plannerPayload.smtpConfigured),
        });
      }
    } catch (err) {
      setState({
        status: 'error',
        data: null,
        error: err.message || 'Could not load your settings.',
      });
    }
  }

  useEffect(() => {
    loadProfileAndSettings();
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
      await loadProfileAndSettings();
    } catch (err) {
      setState((prev) => ({
        ...prev,
        error: err.message || 'Could not delete project.',
      }));
    } finally {
      setDeletingId(null);
    }
  }

  function handleChangeVivaMode(nextMode) {
    setVivaMode(nextMode);
    try {
      localStorage.setItem('impactos_viva_mode', nextMode);
    } catch {
      // Ignore storage errors
    }
  }

  if (state.status === 'loading') {
    return <p className="state-message state-loading">Loading settings...</p>;
  }

  if (state.status === 'error') {
    return (
      <div>
        <p className="state-message state-error" role="alert">
          {state.error}
        </p>
        <button type="button" className="status-link" onClick={loadProfileAndSettings}>
          Try again
        </button>
      </div>
    );
  }

  const { projects = [] } = state.data || {};
  const displayName = user?.name?.trim() || user?.username || 'Developer';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="pl-page">
      <header className="pl-header" style={{ paddingBottom: '1rem' }}>
        <div>
          <h1 className="pl-title">Settings</h1>
          <p className="pl-subtitle">
            Manage your account, preferences, and profile.
          </p>
        </div>
      </header>

      <div className="d-tabs" role="tablist" aria-label="Settings sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'settings'}
          className={`d-tab ${activeTab === 'settings' ? 'd-tab-active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          Settings
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'profile'}
          className={`d-tab ${activeTab === 'profile' ? 'd-tab-active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          Profile
        </button>
      </div>

      {activeTab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <section className="d-card">
            <h2 className="d-card-title">Account &amp; GitHub connection</h2>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div>
                <p style={{ margin: 0, fontWeight: 600 }}>
                  Connected as @{user?.username}
                </p>
                <p className="item-desc" style={{ margin: '0.25rem 0 0' }}>
                  Signed in via GitHub OAuth (public repositories access).
                </p>
              </div>
              {onLogout && (
                <button
                  type="button"
                  className="d-btn-secondary"
                  onClick={onLogout}
                >
                  Log out
                </button>
              )}
            </div>
          </section>

          <section className="d-card">
            <h2 className="d-card-title">Viva &amp; voice preferences</h2>
            <p className="item-desc" style={{ marginBottom: '0.75rem' }}>
              Choose your preferred answer mode when starting a technical viva.
            </p>
            <div className="days-row">
              <button
                type="button"
                className={`day-chip ${vivaMode === 'typing' ? 'day-chip-active' : ''}`}
                onClick={() => handleChangeVivaMode('typing')}
              >
                Typing mode
              </button>
              <button
                type="button"
                className={`day-chip ${vivaMode === 'voice' ? 'day-chip-active' : ''}`}
                onClick={() => handleChangeVivaMode('voice')}
              >
                Voice mode (en-IN)
              </button>
            </div>
          </section>

          <ReminderSettings
            initialSettings={plannerMeta.reminderSettings}
            smtpConfigured={plannerMeta.smtpConfigured}
            onSaved={loadProfileAndSettings}
          />
        </div>
      )}

      {activeTab === 'profile' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <section className="d-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={displayName}
                    style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: '999px',
                      border: '1.5px solid var(--d-border, #dedad3)',
                      objectFit: 'cover',
                    }}
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: '999px',
                      background: '#F5B49A',
                      color: '#171717',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: '1.25rem',
                    }}
                  >
                    {initials || 'U'}
                  </div>
                )}

                <div>
                  <h2 className="d-card-title" style={{ marginBottom: '0.2rem' }}>
                    {displayName}
                  </h2>
                  <p className="item-desc" style={{ margin: 0 }}>
                    @{user?.username} ·{' '}
                    <a
                      href={`https://github.com/${user?.username}`}
                      target="_blank"
                      rel="noreferrer"
                      className="status-link"
                    >
                      View GitHub profile ↗
                    </a>
                  </p>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{projects.length}</div>
                <div className="item-desc">Saved projects</div>
              </div>
            </div>
          </section>

          <section className="d-card">
            <h2 className="d-card-title">My projects</h2>
            {projects.length === 0 ? (
              <p className="state-message state-empty">
                No saved projects yet. Analyze a public GitHub repository to see it here.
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
        </div>
      )}
    </div>
  );
}
