import { useEffect, useState } from 'react';
import { apiFetch, setAuthToken } from './api.js';
import './styles/dashboard.css';
import VivaPanel from './components/VivaPanel.jsx';
import ImprovementsPanel from './components/ImprovementsPanel.jsx';
import ProfilePanel from './components/ProfilePanel.jsx';
import PlannerPanel from './components/PlannerPanel.jsx';
import HistoryPanel from './components/HistoryPanel.jsx';
import LandingPage from './components/landing/LandingPage.jsx';
import DashboardLayout from './components/dashboard/DashboardLayout.jsx';
import ProjectSidebar from './components/dashboard/ProjectSidebar.jsx';
import ProjectHeader from './components/dashboard/ProjectHeader.jsx';
import NewProjectView from './components/dashboard/NewProjectView.jsx';
import ProjectTabs from './components/dashboard/ProjectTabs.jsx';
import WebsitePreview from './components/dashboard/WebsitePreview.jsx';
import RepositoryOverview from './components/dashboard/RepositoryOverview.jsx';
import ProjectActions from './components/dashboard/ProjectActions.jsx';
import AnalysisPanel from './components/dashboard/AnalysisPanel.jsx';
import DiagramsPanel from './components/DiagramsPanel.jsx';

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
    ['tooLarge', 'Files over 5 KB'],
    ['overFileLimit', 'Extra files beyond the 7-file / 12 KB limit'],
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
  const [view, setView] = useState('analyze'); // analyze | thought | planner | profile
  const [projectTab, setProjectTab] = useState('overview'); // overview | analysis | viva | improvements
  const [showLanding, setShowLanding] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [auth, setAuth] = useState({ status: 'loading', user: null, error: '' });
  const [myRepos, setMyRepos] = useState({ status: 'idle', repos: [], error: '' });
  const [projectHistory, setProjectHistory] = useState({ status: 'idle', projects: [], vivas: [] });

  const [analyzeState, setAnalyzeState] = useState({ status: 'empty', data: null, error: '' });
  const [vivaState, setVivaState] = useState({ status: 'idle', session: null, error: '' });
  const [impState, setImpState] = useState({ status: 'idle', plan: null, error: '' });
  const [pendingImprovement, setPendingImprovement] = useState(null);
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

  async function loadSidebarHistory() {
    setProjectHistory((prev) => ({ ...prev, status: 'loading' }));
    try {
      const res = await apiFetch('/api/profile');
      if (!res.ok) throw new Error('Failed to load projects');
      const data = await res.json();
      setProjectHistory({
        status: 'ready',
        projects: data.projects || [],
        vivas: data.vivaHistory || [],
      });
    } catch {
      setProjectHistory({ status: 'error', projects: [], vivas: [] });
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
      const user = data.user || null;
      setAuth({ status: 'ready', user, error: authError });
      if (user) {
        loadMyRepos();
        loadSidebarHistory();
      }
    } catch {
      setAuth({ status: 'ready', user: null, error: authError });
    }
  }

  async function handleLogout() {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setAuthToken('');
    setAuth({ status: 'ready', user: null, error: '' });
    setMyRepos({ status: 'idle', repos: [], error: '' });
    setProjectHistory({ status: 'idle', projects: [], vivas: [] });
    setAnalyzeState({ status: 'empty', data: null, error: '' });
    setVivaState({ status: 'idle', session: null, error: '' });
    setImpState({ status: 'idle', plan: null, error: '' });
    setView('analyze');
  }

  useEffect(() => {
    checkHealth();
    checkAuth();
  }, []);

  async function openSavedProject(project) {
    setRepoUrl(project.repo_url);
    setView('analyze');
    setProjectTab('overview');
    setAnalyzeState({ status: 'loading', data: null, error: '' });
    setVivaState({ status: 'idle', session: null, error: '' });
    setImpState({ status: 'idle', plan: null, error: '' });
    setSidebarOpen(false);

    try {
      const qs = project.commit_sha ? `?commitSha=${encodeURIComponent(project.commit_sha)}` : '';
      const res = await apiFetch(
        `/api/projects/${encodeURIComponent(project.owner)}/${encodeURIComponent(project.repo)}/saved${qs}`
      );
      if (res.ok) {
        const payload = await res.json();
        setAnalyzeState({ status: 'ready', data: payload, error: '' });
        return;
      }
    } catch {
      // Fall back to /api/analyze if saved fetch fails.
    }

    await runAnalysis(project.repo_url);
  }

  async function runAnalysis(targetUrl) {
    const check = parseGitHubRepoUrl(targetUrl);
    if (!check.valid) {
      setAnalyzeState({ status: 'error', data: null, error: check.error });
      return;
    }

    setView('analyze');
    setProjectTab('overview');
    setAnalyzeState({ status: 'loading', data: null, error: '' });
    setVivaState({ status: 'idle', session: null, error: '' });
    setImpState({ status: 'idle', plan: null, error: '' });
    setSidebarOpen(false);

    try {
      const response = await apiFetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl.trim() }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error || `Analysis failed with status ${response.status}.`);
      }

      setAnalyzeState({ status: 'ready', data: payload, error: '' });
      loadSidebarHistory();
    } catch (err) {
      setAnalyzeState({
        status: 'error',
        data: null,
        error: err.message || 'Could not analyze repository.',
      });
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    runAnalysis(repoUrl);
  }

  async function startViva(targetView = 'tab') {
    if (!analyzeState.data || vivaState.status === 'loading') return;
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
      if (targetView === 'thought') {
        setView('thought');
      } else {
        setView('analyze');
        setProjectTab('viva');
      }
      loadSidebarHistory();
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
      setImpState({ status: 'active', plan: payload.plan, error: '' });
      setView('analyze');
      setProjectTab('improvements');
    } catch (err) {
      setImpState({
        status: 'error',
        plan: null,
        error: err.message || 'Could not generate improvements.',
      });
    }
  }

  function startNewAnalysis() {
    setShowLanding(false);
    setRepoUrl('');
    setAnalyzeState({ status: 'empty', data: null, error: '' });
    setVivaState({ status: 'idle', session: null, error: '' });
    setImpState({ status: 'idle', plan: null, error: '' });
    setView('analyze');
    setProjectTab('overview');
    setSidebarOpen(false);
  }

  if (auth.status === 'loading') {
    return (
      <div className="landing-page">
        <div className="landing-inner">
          <img src="/logo.png" alt="Impactos logo" className="landing-logo" />
          <p className="state-message state-loading">Checking session...</p>
        </div>
      </div>
    );
  }

  if (!auth.user || showLanding) {
    return (
      <LandingPage
        user={auth.user}
        authError={auth.error}
        onEnterDashboard={() => setShowLanding(false)}
        onLogout={handleLogout}
      />
    );
  }

  const result = analyzeState.data;
  const skippedItems = formatSkippedList(result?.skipped);

  return (
    <DashboardLayout
      sidebarOpen={sidebarOpen}
      onCloseSidebar={() => setSidebarOpen(false)}
      onOpenSidebar={() => setSidebarOpen(true)}
      health={health}
      onRecheckHealth={checkHealth}
      sidebar={
        <ProjectSidebar
          user={auth.user}
          projects={projectHistory.projects}
          projectStatus={projectHistory.status}
          activeOwner={result?.owner}
          activeRepo={result?.repo}
          view={view}
          sidebarOpen={sidebarOpen}
          onCloseSidebar={() => setSidebarOpen(false)}
          onBrandClick={() => {
            setSidebarOpen(false);
            setShowLanding(true);
          }}
          onNewProject={startNewAnalysis}
          onSelectProject={openSavedProject}
          onNavigate={setView}
          onLogout={handleLogout}
        />
      }
    >
      {view === 'history' && (
        <HistoryPanel
          projects={projectHistory.projects}
          vivaHistory={projectHistory.vivas}
          onOpenProject={(owner, repo) => {
            const match = projectHistory.projects.find(
              (p) => p.owner === owner && p.repo === repo
            );
            if (match) {
              openSavedProject(match);
            }
          }}
        />
      )}

      {view === 'planner' && (
        <PlannerPanel
          user={auth.user}
          pendingImprovement={pendingImprovement}
          onClearPendingImprovement={() => setPendingImprovement(null)}
          onNavigateToPlan={() => {
            setView('analyze');
            if (result) {
              setProjectTab('improvements');
            }
          }}
        />
      )}

      {(view === 'profile' || view === 'settings') && (
        <ProfilePanel
          user={auth.user}
          onLogout={handleLogout}
          onSelectRepoUrl={(url) => {
            const match = projectHistory.projects.find((p) => p.repo_url === url);
            if (match) {
              openSavedProject(match);
            } else {
              setRepoUrl(url);
              runAnalysis(url);
            }
          }}
        />
      )}

      {view === 'thought' && (
        <>
          {vivaState.status === 'active' && vivaState.session ? (
            <VivaPanel
              session={vivaState.session}
              onExit={() => setVivaState({ status: 'idle', session: null, error: '' })}
              onOpenImprovements={(vivaId) => openImprovements(vivaId)}
            />
          ) : (
            <section className="thought-hub">
              <header className="header">
                <h1 className="d-proj-title">Thought &amp; Viva</h1>
                <p className="subtitle">
                  Test your understanding of your own code with 5 targeted questions (typing or en-IN voice mode).
                </p>
              </header>

              {result ? (
                <div className="viva-cta-row">
                  <p className="item-desc">
                    Active project: <strong>{result.owner}/{result.repo}</strong>
                  </p>
                  <div className="viva-actions">
                    <button
                      type="button"
                      className="d-btn-primary"
                      disabled={vivaState.status === 'loading'}
                      onClick={() => startViva('thought')}
                    >
                      {vivaState.status === 'loading'
                        ? 'Preparing 5 viva questions...'
                        : 'Five question viva'}
                    </button>
                  </div>
                  {vivaState.status === 'error' && (
                    <p className="state-message state-error" role="alert">
                      {vivaState.error}
                    </p>
                  )}
                </div>
              ) : (
                <p className="state-message state-empty">
                  Select a project from the sidebar or analyze a GitHub repository first to start a viva.
                </p>
              )}

              {projectHistory.vivas.length > 0 && (
                <div className="d-card" style={{ marginTop: '1.5rem' }}>
                  <h2 className="d-card-title">Recent viva sessions</h2>
                  <ul className="list">
                    {projectHistory.vivas.map((v) => (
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
                </div>
              )}
            </section>
          )}
        </>
      )}

      {view === 'analyze' && (
        <>
          {analyzeState.status !== 'ready' ? (
            <NewProjectView
              repoUrl={repoUrl}
              onChangeUrl={(val) => {
                setRepoUrl(val);
                if (analyzeState.status === 'error') {
                  setAnalyzeState({ status: 'empty', data: null, error: '' });
                }
              }}
              onSubmit={handleSubmit}
              onRetry={() => runAnalysis(repoUrl)}
              loading={analyzeState.status === 'loading'}
              error={analyzeState.error}
              myRepos={myRepos}
              onReloadRepos={loadMyRepos}
            />
          ) : (
            result && (
              <>
                <ProjectHeader result={result} />
                <ProjectTabs activeTab={projectTab} onChangeTab={setProjectTab} />

              <div className="d-tab-panel" key={projectTab}>
                {projectTab === 'overview' && (
                  <>
                    <div className="d-overview-grid">
                      <WebsitePreview
                        homepage={result.repoStats?.homepage}
                        owner={result.owner}
                        repo={result.repo}
                      />
                      <RepositoryOverview result={result} />
                    </div>

                    <ProjectActions
                      vivaLoading={vivaState.status === 'loading'}
                      impLoading={impState.status === 'loading'}
                      onStartViva={() => startViva('tab')}
                      onGetImprovements={() => openImprovements(null)}
                      vivaError={vivaState.error}
                      impError={impState.error}
                    />
                  </>
                )}

                {projectTab === 'analysis' && (
                  <AnalysisPanel result={result} skippedItems={skippedItems} />
                )}

                {projectTab === 'diagrams' && (
                  <DiagramsPanel
                    owner={result.owner}
                    repo={result.repo}
                    commitSha={result.commitSha}
                    architecture={result.analysis.architecture || []}
                  />
                )}

                {projectTab === 'viva' && (
                  <>
                    {vivaState.status === 'active' && vivaState.session ? (
                      <VivaPanel
                        session={vivaState.session}
                        onExit={() => setVivaState({ status: 'idle', session: null, error: '' })}
                        onOpenImprovements={(vivaId) => openImprovements(vivaId)}
                      />
                    ) : (
                      <section className="d-card">
                        <h2 className="d-card-title">Technical Viva</h2>
                        <p className="item-desc" style={{ marginBottom: '1rem' }}>
                          Practise 5 code-specific questions for {result.owner}/{result.repo} using typing or en-IN voice mode.
                        </p>
                        <div>
                          <button
                            type="button"
                            className="d-btn-primary"
                            disabled={vivaState.status === 'loading'}
                            onClick={() => startViva('tab')}
                          >
                            {vivaState.status === 'loading'
                              ? 'Preparing 5 viva questions...'
                              : 'Five question viva'}
                          </button>
                        </div>
                        {vivaState.status === 'error' && (
                          <p className="state-message state-error" role="alert">
                            {vivaState.error}
                          </p>
                        )}
                      </section>
                    )}
                  </>
                )}

                {projectTab === 'improvements' && (
                  <>
                    {impState.status === 'active' && impState.plan ? (
                      <ImprovementsPanel
                        plan={impState.plan}
                        onExit={() => setProjectTab('overview')}
                        onPlanTasks={(payload) => {
                          setPendingImprovement(payload);
                          setView('planner');
                        }}
                      />
                    ) : (
                      <section className="d-card">
                        <h2 className="d-card-title">Project Improvements</h2>
                        <p className="item-desc" style={{ marginBottom: '1rem' }}>
                          Get up to 3 focused, step-by-step improvements with curated free resources for {result.owner}/{result.repo}.
                        </p>
                        <div>
                          <button
                            type="button"
                            className="d-btn-primary"
                            disabled={impState.status === 'loading'}
                            onClick={() => openImprovements(null)}
                          >
                            {impState.status === 'loading'
                              ? 'Finding improvements...'
                              : 'Get improvements (max 3)'}
                          </button>
                        </div>
                        {impState.status === 'error' && (
                          <p className="state-message state-error" role="alert">
                            {impState.error}
                          </p>
                        )}
                      </section>
                    )}
                  </>
                )}
              </div>
            </>
            )
          )}
        </>
      )}
    </DashboardLayout>
  );
}
