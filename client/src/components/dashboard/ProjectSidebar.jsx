import GitHubIcon from './GitHubIcon.jsx';

export default function ProjectSidebar({
  user,
  projects,
  projectStatus,
  activeOwner,
  activeRepo,
  view,
  sidebarOpen,
  onCloseSidebar,
  onBrandClick,
  onNewProject,
  onSelectProject,
  onNavigate,
  onLogout,
}) {
  return (
    <aside className={`d-sidebar ${sidebarOpen ? 'd-sidebar-open' : ''}`}>
      <div className="d-sidebar-top">
        <button type="button" className="d-brand" onClick={onBrandClick}>
          <img src="/logo.png" alt="ImpactOS logo" className="d-brand-logo" />
          <span className="d-brand-name">ImpactOS</span>
        </button>

        <button type="button" className="d-new-btn" onClick={onNewProject}>
          + New project
        </button>
      </div>

      <div className="d-sidebar-projects">
        <p className="d-sidebar-label">Projects</p>

        {projectStatus === 'loading' && (
          <p className="d-sidebar-muted">Loading projects...</p>
        )}
        {projectStatus === 'ready' && projects.length === 0 && (
          <p className="d-sidebar-muted">No projects analyzed yet.</p>
        )}
        {projectStatus === 'error' && (
          <p className="d-sidebar-muted">Could not load projects.</p>
        )}

        <ul className="d-project-list">
          {projects.map((p) => {
            const isSelected =
              view === 'analyze' &&
              activeOwner?.toLowerCase() === p.owner &&
              activeRepo?.toLowerCase() === p.repo;

            return (
              <li key={p.id}>
                <button
                  type="button"
                  className={`d-project-item ${isSelected ? 'd-project-item-active' : ''}`}
                  onClick={() => {
                    onSelectProject(p);
                    onCloseSidebar();
                  }}
                  title={`${p.owner}/${p.repo}`}
                >
                  <GitHubIcon size={16} />
                  <span className="d-project-name">
                    {p.owner}/{p.repo}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="d-sidebar-bottom">
        <button
          type="button"
          className={`d-nav-btn ${view === 'history' ? 'd-nav-btn-active' : ''}`}
          onClick={() => {
            onNavigate('history');
            onCloseSidebar();
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <polyline points="12 7 12 12 15 14" />
          </svg>
          <span>History</span>
        </button>

        <button
          type="button"
          className={`d-nav-btn ${view === 'planner' ? 'd-nav-btn-active' : ''}`}
          onClick={() => {
            onNavigate('planner');
            onCloseSidebar();
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="3" />
            <line x1="3" y1="10" x2="21" y2="10" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="16" y1="2" x2="16" y2="6" />
          </svg>
          <span>Planner</span>
        </button>

        <button
          type="button"
          className={`d-nav-btn ${view === 'settings' || view === 'profile' ? 'd-nav-btn-active' : ''}`}
          onClick={() => {
            onNavigate('settings');
            onCloseSidebar();
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span>Settings</span>
        </button>

        <div className="d-profile-row">
          <button
            type="button"
            className={`d-profile-btn ${view === 'settings' || view === 'profile' ? 'd-nav-btn-active' : ''}`}
            onClick={() => {
              onNavigate('settings');
              onCloseSidebar();
            }}
          >
            {user.avatarUrl && (
              <img src={user.avatarUrl} alt={user.username} className="d-avatar" />
            )}
            <span className="d-username">@{user.username}</span>
          </button>

          <button
            type="button"
            className="d-logout-btn"
            onClick={onLogout}
            title="Logout"
            aria-label="Logout"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
