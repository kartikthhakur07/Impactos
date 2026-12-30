import GitHubIcon from './GitHubIcon.jsx';

export default function RepositoryInput({
  repoUrl,
  onChangeUrl,
  onSubmit,
  loading,
  error,
  myRepos,
  onPickRepo,
}) {
  return (
    <div className="d-repo-form">
      {myRepos.status === 'ready' && myRepos.repos.length > 0 && (
        <div>
          <label className="d-privacy-note" htmlFor="my-repos-select" style={{ display: 'block', marginBottom: '0.35rem' }}>
            Pick from your public GitHub repositories:
          </label>
          <select
            id="my-repos-select"
            className="input"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) onPickRepo(e.target.value);
            }}
          >
            <option value="">Choose a repository...</option>
            {myRepos.repos.map((r) => (
              <option key={r.id} value={r.url}>
                {r.fullName} {r.language ? `(${r.language})` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      <form onSubmit={onSubmit} noValidate>
        <div className="d-input-bar">
          <div className="d-input-wrap">
            <GitHubIcon size={18} />
            <input
              id="github-url"
              className="d-url-input"
              type="url"
              value={repoUrl}
              onChange={(e) => onChangeUrl(e.target.value)}
              placeholder="https://github.com/username/repository"
              autoComplete="off"
              aria-label="Public GitHub repository URL"
            />
          </div>

          <button type="submit" className="d-analyze-btn" disabled={loading}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" />
            </svg>
            <span>{loading ? 'Analyzing...' : 'Analyze'}</span>
          </button>
        </div>
      </form>

      <p className="d-privacy-note">
        Uses Groq free-tier AI; code sent for analysis may be logged under provider free-tier terms. Public GitHub repositories only.
      </p>

      {error && (
        <p className="state-message state-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
