import { useEffect, useState } from 'react';
import { apiFetch, apiUrl, setAuthToken } from './api.js';
import VivaPanel from './components/VivaPanel.jsx';
import ImprovementsPanel from './components/ImprovementsPanel.jsx';
import ProfilePanel from './components/ProfilePanel.jsx';
import PlannerPanel from './components/PlannerPanel.jsx';

function parseGitHubRepoUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please paste a GitHub repository URL.' };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'That does not look like a valid URL.' };
  }

  if (parsed.hostname !== 'github.com' && parsed.hostname !== 'www.github.com') {
    return { valid: false, error: 'Please enter a github.com repository URL.' };
  }

  const parts = parsed.pathname.split('/').filter(Boolean);
  if (parts.length < 2) {
    return {
      valid: false,
      error: 'Include both the owner and repository name (for example, https://github.com/owner/repo).',
    };
  }

  return { valid: true };
}

function formatSkippedList(skipped) {
  if (!skipped) return [];
  const labels = [
    ['ignoredFolders', 'Ignored folders (node_modules, build, dist, etc.)'],
    ['envFiles', '.env files'],
    ['lockFiles', 'Lock files'],
    ['imagesOrBinary', 'Images and binary files'],
    ['tooLarge', 'Files over 8 KB'],
    ['overFileLimit', 'Extra files beyond the 10-file / 20 KB limit'],
  ];

  return labels
    .map(([key, label]) => {
      const entry = skipped[key];
      if (!entry || entry.count === 0) return null;
      return { key, label, count: entry.count, examples: entry.examples || [] };
    })
    .filter(Boolean);
}

export default function App() {
  const [repoUrl, setRepoUrl] = useState('');
  const [view, setView] = useState('analyze');
  const [pendingImprovement, setPendingImprovement] = useState(null);
  const [auth, setAuth] = useState({ status: 'loading', user: null, error: '' });
  const [myRepos, setMyRepos] = useState({ status: 'idle', repos: [], error: '' });
  const [analyzeState, setAnalyzeState] = useState({ status: 'empty', data: null, error: '' });
  const [vivaState, setVivaState] = useState({ status: 'idle', session: null, error: '' });
  const [impState, setImpState] = useState({ status: 'idle', plan: null, error: '' });
  const [health, setHealth] = useState({ status: 'loading', data: null, error: null });

  async function checkHealth() {
    setHealth({ status: 'loading', data: null, error: null });
    try {
      const response = await apiFetch('/api/health');
      if (!response.ok) {
        throw new Error(`Server responded with status ${response.status}`);
      }
      const data = await response.json();
      setHealth({ status: 'ready', data, error: null });
    } catch (err) {
      setHealth({
        status: 'error',
        data: null,
        error: err.message || 'Could not reach the server.',
      });
    }
  }

  async function checkAuth() {
    if (window.location.hash.startsWith('#token=')) {
      const token = decodeURIComponent(window.location.hash.slice(7));
      setAuthToken(token);
      window.history.replaceState({}, '', window.location.pathname + window.location.search);
    }

    const params = new URLSearchParams(window.location.search);
    const authError = params.get('authError') || '';
    if (authError) {
      window.history.replaceState({}, '', window.location.pathname);
    }

    try {
      const res = await apiFetch('/api/auth/me');
      const data = await res.json();
      setAuth({ status: 'ready', user: data.user || null, error: authError });
      if (data.user) {
        loadMyRepos();
      }
    } catch {
      setAuth({ status: 'ready', user: null, error: authError });
    }
  }

  async function loadMyRepos() {
    setMyRepos({ status: 'loading', repos: [], error: '' });
    try {
      const res = await apiFetch('/api/github/my-repos');
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || 'Could not load your repositories.');
      }
      setMyRepos({ status: 'ready', repos: data.repos || [], error: '' });
    } catch (err) {
      setMyRepos({
        status: 'error',
        repos: [],
        error: err.message || 'Could not load your repositories.',
      });
    }
  }

  async function handleLogout() {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setAuthToken('');
    setAuth({ status: 'ready', user: null, error: '' });
    setMyRepos({ status: 'idle', repos: [], error: '' });
    setView('analyze');
  }

  useEffect(() => {
    checkHealth();
    checkAuth();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const check = parseGitHubRepoUrl(repoUrl);

    if (!check.valid) {
      setAnalyzeState({ status: 'error', data: null, error: check.error });
      return;
    }

    setAnalyzeState({ status: 'loading', data: null, error: '' });
    setVivaState({ status: 'idle', session: null, error: '' });
    setImpState({ status: 'idle', plan: null, error: '' });

    try {
      const response = await apiFetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: repoUrl.trim() }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(payload?.error || `Analysis failed with status ${response.status}.`);
      }

      setAnalyzeState({ status: 'ready', data: payload, error: '' });
    } catch (err) {
      setAnalyzeState({
        status: 'error',
        data: null,
        error: err.message || 'Could not analyze repository.',
      });
    }
  }

  async function startViva() {
    if (!analyzeState.data) return;
    setVivaState({ status: 'loading', session: null, error: '' });
    try {
      const response = await apiFetch('/api/viva/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          owner: analyzeState.data.owner,
          repo: analyzeState.data.repo,
          commitSha: analyzeState.data.commitSha,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error || 'Could not start viva.');
      }
      setVivaState({ status: 'active', session: payload.session, error: '' });
    } catch (err) {
      setVivaState({
        status: 'error',
        session: null,
        error: err.message || 'Could not start viva.',
      });
    }
  }

  async function openImprovements(vivaSessionId = null) {
    if (!analyzeState.data) return;
    setImpState({ status: 'loading', plan: null, error: '' });
    try {
      const response = await apiFetch('/api/improvements/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          owner: analyzeState.data.owner,
          repo: analyzeState.data.repo,
          commitSha: analyzeState.data.commitSha,
          vivaSessionId,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error || 'Could not generate improvements.');
      }
      setVivaState({ status: 'idle', session: null, error: '' });
      setImpState({ status: 'active', plan: payload.plan, error: '' });
    } catch (err) {
      setImpState({
        status: 'error',
        plan: null,
        error: err.message || 'Could not generate improvements.',
      });
    }
  }

  const result = analyzeState.data;
  const skippedItems = formatSkippedList(result?.skipped);

  return (
    <div className="page">
      <main>
        <nav className="topbar">
          <span className="wordmark">Impactos</span>
          <div className="topbar-actions">
            {auth.user ? (
              <>
                <button
                  type="button"
                  className={`nav-link ${view === 'analyze' ? 'nav-active' : ''}`}
                  onClick={() => setView('analyze')}
                >
                  Analyze
                </button>
                <button
                  type="button"
                  className={`nav-link ${view === 'profile' ? 'nav-active' : ''}`}
                  onClick={() => setView('profile')}
                >
                  Profile
                </button>
                <button
                  type="button"
                  className={`nav-link ${view === 'planner' ? 'nav-active' : ''}`}
                  onClick={() => setView('planner')}
                >
                  Planner
                </button>
                <span className="user-pill">@{auth.user.username}</span>
                <button type="button" className="status-link" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <a className="button-secondary link-button" href={apiUrl('/api/auth/github')}>
                Sign in with GitHub
              </a>
            )}
          </div>
        </nav>

        {auth.error && (
          <p className="state-message state-error" role="alert">
            {auth.error}
          </p>
        )}

        {view === 'planner' && auth.user ? (
          <PlannerPanel
            user={auth.user}
            pendingImprovement={pendingImprovement}
            onClearPendingImprovement={() => setPendingImprovement(null)}
          />
        ) : view === 'profile' && auth.user ? (
          <ProfilePanel
            user={auth.user}
            onSelectRepoUrl={(url) => {
              setRepoUrl(url);
              setView('analyze');
            }}
          />
        ) : (
          <>
        <header className="header">
          <h1 className="title">Understand, explain, and improve your project.</h1>
          <p className="subtitle">
            Paste a public GitHub repository link to analyze its architecture, concepts, and weak points.
          </p>
        </header>

        {auth.user && (
          <div className="repo-picker">
            <label className="label" htmlFor="my-repos-select">
              Pick from your public GitHub repositories
            </label>
            {myRepos.status === 'loading' && (
              <p className="state-message state-loading">Loading your public repositories...</p>
            )}
            {myRepos.status === 'error' && (
              <p className="state-message state-error">{myRepos.error}</p>
            )}
            {myRepos.status === 'ready' && myRepos.repos.length === 0 && (
              <p className="state-message state-empty">No public repositories found on your account.</p>
            )}
            {myRepos.status === 'ready' && myRepos.repos.length > 0 && (
              <select
                id="my-repos-select"
                className="input"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) setRepoUrl(e.target.value);
                }}
              >
                <option value="">Choose a repository...</option>
                {myRepos.repos.map((r) => (
                  <option key={r.id} value={r.url}>
                    {r.fullName} {r.language ? `(${r.language})` : ''}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <form className="form" onSubmit={handleSubmit} noValidate>
          <label className="label" htmlFor="github-url">
            Public GitHub repository URL
          </label>
          <div className="input-row">
            <input
              id="github-url"
              className="input"
              type="url"
              value={repoUrl}
              onChange={(e) => {
                setRepoUrl(e.target.value);
                if (analyzeState.status === 'error') {
                  setAnalyzeState({ status: 'empty', data: null, error: '' });
                }
              }}
              placeholder="https://github.com/username/repository"
              autoComplete="off"
            />
            <button
              className="button"
              type="submit"
              disabled={analyzeState.status === 'loading'}
            >
              {analyzeState.status === 'loading' ? 'Analyzing...' : 'Analyze'}
            </button>
          </div>

          <p className="disclosure">
            Privacy notice: Impactos uses the Groq API free tier. Code sent for analysis may be logged or used by the provider according to its free-tier terms. Only submit public repositories.
          </p>

          {analyzeState.status === 'empty' && (
            <p className="state-message state-empty">
              Enter a public GitHub repository URL to begin.
            </p>
          )}
          {analyzeState.status === 'loading' && (
            <p className="state-message state-loading">
              Fetching repository files and running analysis. This may take 10–20 seconds...
            </p>
          )}
          {analyzeState.status === 'error' && (
            <p className="state-message state-error" role="alert">
              {analyzeState.error}
            </p>
          )}
        </form>

        {analyzeState.status === 'ready' && result && impState.status === 'active' && impState.plan && (
          <ImprovementsPanel
            plan={impState.plan}
            onExit={() => setImpState({ status: 'idle', plan: null, error: '' })}
            onPlanTasks={
              auth.user
                ? (payload) => {
                    setPendingImprovement(payload);
                    setView('planner');
                  }
                : null
            }
          />
        )}

        {analyzeState.status === 'ready' && result && impState.status !== 'active' && vivaState.status === 'active' && vivaState.session && (
          <VivaPanel
            session={vivaState.session}
            onExit={() => setVivaState({ status: 'idle', session: null, error: '' })}
            onOpenImprovements={(vivaId) => openImprovements(vivaId)}
          />
        )}

        {analyzeState.status === 'ready' && result && impState.status !== 'active' && vivaState.status !== 'active' && (
          <article className="analysis">
            <div className="analysis-meta">
              <span>
                <strong>
                  {result.owner}/{result.repo}
                </strong>{' '}
                · branch <code>{result.defaultBranch}</code> · commit{' '}
                <code>{result.commitSha.slice(0, 7)}</code>
              </span>
              <span>
                {result.cached ? 'Loaded from saved commit cache' : `Analyzed with ${result.model}`}
              </span>
            </div>

            <div className="viva-cta-row">
              <div className="viva-actions">
                <button
                  type="button"
                  className="button"
                  disabled={vivaState.status === 'loading' || impState.status === 'loading'}
                  onClick={startViva}
                >
                  {vivaState.status === 'loading'
                    ? 'Preparing 5 viva questions...'
                    : 'Start 5-question viva'}
                </button>
                <button
                  type="button"
                  className="button-secondary"
                  disabled={vivaState.status === 'loading' || impState.status === 'loading'}
                  onClick={() => openImprovements(null)}
                >
                  {impState.status === 'loading'
                    ? 'Finding improvements...'
                    : 'Get improvements (max 3)'}
                </button>
              </div>
              {vivaState.status === 'error' && (
                <p className="state-message state-error" role="alert">
                  {vivaState.error}
                </p>
              )}
              {impState.status === 'error' && (
                <p className="state-message state-error" role="alert">
                  {impState.error}
                </p>
              )}
            </div>

            <section className="section">
              <h2 className="section-title">Summary</h2>
              <p className="section-body">{result.analysis.summary}</p>
            </section>

            <section className="section">
              <h2 className="section-title">Tech stack</h2>
              <ul className="list">
                {result.analysis.techStack.map((item, idx) => (
                  <li key={idx} className="list-item">
                    <div className="item-head">
                      <strong>{item.name}</strong>
                      <code className="file-tag">{item.file}</code>
                    </div>
                    <p className="item-desc">{item.reason}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="section">
              <h2 className="section-title">How the parts connect</h2>
              <ul className="list">
                {result.analysis.architecture.map((item, idx) => (
                  <li key={idx} className="list-item">
                    <div className="item-head">
                      <strong>
                        {item.part} → {item.connectsTo}
                      </strong>
                      <code className="file-tag">{item.file}</code>
                    </div>
                    <p className="item-desc">{item.explanation}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="section">
              <h2 className="section-title">Key technical concepts</h2>
              <ul className="list">
                {result.analysis.keyConcepts.map((item, idx) => (
                  <li key={idx} className="list-item">
                    <div className="item-head">
                      <strong>{item.concept}</strong>
                      <code className="file-tag">{item.file}</code>
                    </div>
                    <p className="item-desc">{item.explanation}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="section">
              <h2 className="section-title">Weak points</h2>
              <ul className="list">
                {result.analysis.weakPoints.map((item, idx) => (
                  <li key={idx} className="list-item">
                    <div className="item-head">
                      <strong>{item.issue}</strong>
                      <code className="file-tag">{item.file}</code>
                    </div>
                    <p className="item-desc">{item.suggestion}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="section section-muted">
              <h2 className="section-title">Files inspected & skipped</h2>
              <p className="item-desc">
                Analyzed {result.filesAnalyzed?.length || 0} files:{' '}
                {(result.filesAnalyzed || []).map((f) => f.path).join(', ')}
              </p>
              {skippedItems.length > 0 ? (
                <ul className="skipped-list">
                  {skippedItems.map((s) => (
                    <li key={s.key}>
                      {s.label}: {s.count}
                      {s.examples.length > 0 ? ` (e.g. ${s.examples.join(', ')})` : ''}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="item-desc">No files were skipped.</p>
              )}
              {result.skipped?.truncatedTree && (
                <p className="item-desc">
                  Note: GitHub truncated the full file tree because this repository is very large.
                </p>
              )}
            </section>
          </article>
        )}
          </>
        )}
      </main>

      <footer className="footer">
        <div>
          {health.status === 'loading' && <span>Checking server connection...</span>}
          {health.status === 'error' && (
            <span className="status-error">Server offline ({health.error})</span>
          )}
          {health.status === 'ready' && (
            <span>
              Server: <span className="status-ok">online</span>
              {' · '}
              Database:{' '}
              <span className={health.data.database === 'connected' ? 'status-ok' : 'status-error'}>
                {health.data.database}
              </span>
              {health.data.databaseError ? ` (${health.data.databaseError})` : ''}
              {!health.data.aiConfigured ? ' · AI key missing' : ''}
            </span>
          )}
        </div>
        <button type="button" className="status-link" onClick={checkHealth}>
          Recheck
        </button>
      </footer>
    </div>
  );
}
