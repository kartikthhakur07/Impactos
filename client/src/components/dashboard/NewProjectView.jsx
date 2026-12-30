import { useEffect, useMemo, useRef, useState } from 'react';
import GitHubIcon from './GitHubIcon.jsx';

function formatUpdatedDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function isQuickValidGitHubUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname !== 'github.com' && parsed.hostname !== 'www.github.com') {
      return false;
    }
    const parts = parsed.pathname.split('/').filter(Boolean);
    return parts.length >= 2;
  } catch {
    return false;
  }
}

export default function NewProjectView({
  repoUrl,
  onChangeUrl,
  onSubmit,
  onRetry,
  loading,
  error,
  myRepos,
  onReloadRepos,
}) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [blinking, setBlinking] = useState(false);
  const popoverRef = useRef(null);
  const inputRef = useRef(null);

  // Subtle occasional character blink
  useEffect(() => {
    const interval = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 160);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!popoverOpen) return undefined;

    function handleClickOutside(e) {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setPopoverOpen(false);
      }
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setPopoverOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [popoverOpen]);

  const filteredRepos = useMemo(() => {
    const list = myRepos?.repos || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (r) =>
        r.fullName?.toLowerCase().includes(q) ||
        r.language?.toLowerCase().includes(q)
    );
  }, [myRepos?.repos, searchQuery]);

  const trimmedUrl = repoUrl.trim();
  const hasUrl = trimmedUrl.length > 0;
  const isUrlValid = isQuickValidGitHubUrl(trimmedUrl);
  const showInlineInvalid = hasUrl && !isUrlValid && !error;

  function handleSelectRepo(url) {
    onChangeUrl(url);
    setPopoverOpen(false);
    setSearchQuery('');
    inputRef.current?.focus();
  }

  return (
    <div className="np-shell">
      <p className="d-breadcrumb np-breadcrumb">
        <span>Projects</span>
        <span aria-hidden="true">&gt;</span>
        <span className="d-breadcrumb-current">New project</span>
      </p>

      <div className="np-center">
        {/* ImpactOS Developer Illustration */}
        <svg
          viewBox="0 0 260 140"
          className={`np-illustration ${loading ? 'np-illustration-working' : ''}`}
          role="img"
          aria-label="ImpactOS developer working on a laptop with books and a coffee mug"
        >
          {/* Spark / focus lines */}
          <path d="M28 54 L14 44 M24 72 L10 72" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M232 52 L246 44" stroke="#F5B49A" strokeWidth="2.6" strokeLinecap="round" />

          {/* Hair */}
          <path d="M80 86 C78 46, 102 28, 130 28 C158 28, 182 46, 180 86 Z" fill="#171717" />
          {/* Face */}
          <path d="M89 86 C89 54, 106 38, 130 38 C154 38, 171 54, 171 86 Z" fill="#F5B49A" stroke="#171717" strokeWidth="2.4" />

          {/* Eyes */}
          {blinking ? (
            <>
              <path d="M106 64 Q114 68 122 64" fill="none" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M138 64 Q146 68 154 64" fill="none" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="114" cy="63" r="10.5" fill="#FFFFFF" stroke="#171717" strokeWidth="2.4" />
              <circle cx="146" cy="63" r="10.5" fill="#FFFFFF" stroke="#171717" strokeWidth="2.4" />
              <circle cx="115.5" cy="64.5" r="4.5" fill="#171717" />
              <circle cx="147.5" cy="64.5" r="4.5" fill="#171717" />
            </>
          )}

          {/* Small stack of books on left */}
          <rect x="28" y="114" width="52" height="14" rx="4" fill="#FFFFFF" stroke="#171717" strokeWidth="2.2" />
          <rect x="33" y="100" width="44" height="14" rx="4" fill="#F5B49A" stroke="#171717" strokeWidth="2.2" />

          {/* Laptop */}
          <rect x="82" y="80" width="96" height="50" rx="7" fill="#E5E1D8" stroke="#171717" strokeWidth="2.6" />
          {/* ImpactOS Logo on laptop */}
          <rect x="118" y="93" width="24" height="24" rx="5" fill="#171717" />
          <rect x="124" y="98" width="12" height="2.8" rx="1" fill="#FAF8F4" />
          <rect x="124" y="103.5" width="12" height="2.8" rx="1" fill="#FAF8F4" />
          <rect x="121.5" y="109" width="17" height="2.8" rx="1" fill="#FAF8F4" />

          {/* Coffee mug on right */}
          <path d="M196 72 C194 65, 198 60, 196 54 M207 72 C205 65, 209 60, 207 54" fill="none" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
          <path d="M219 92 C228 92, 228 108, 219 108" fill="none" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="188" y="82" width="31" height="34" rx="6" fill="#F5B49A" stroke="#171717" strokeWidth="2.4" />
          <text x="203.5" y="103" textAnchor="middle" fontSize="10" fontWeight="700" fill="#171717">
            &lt;/&gt;
          </text>

          {/* Baseline */}
          <line x1="14" y1="130" x2="246" y2="130" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" />
        </svg>

        {loading ? (
          <div className="np-loading-block" role="status" aria-live="polite">
            <h1 className="np-heading">Understanding your codebase...</h1>
            <p className="np-subheading">
              Reading repository structure, key files, and how the parts connect.
            </p>
            <div className="np-progress-track" aria-hidden="true">
              <div className="np-progress-indeterminate" />
            </div>
          </div>
        ) : (
          <>
            <div className="np-heading-wrap">
              <h1 className="np-heading">What are you building?</h1>
              <p className="np-subheading">
                Connect a repository. Understand what you&apos;ve built.
              </p>
            </div>

            <div className="np-composer-wrap" ref={popoverRef}>
              <form className="np-composer" onSubmit={onSubmit} noValidate>
                <div className="np-composer-top">
                  <span className="np-composer-icon" aria-hidden="true">
                    <GitHubIcon size={20} />
                  </span>
                  <input
                    ref={inputRef}
                    id="github-url"
                    className="np-composer-input"
                    type="url"
                    value={repoUrl}
                    onChange={(e) => onChangeUrl(e.target.value)}
                    placeholder="Paste your GitHub repository URL..."
                    autoComplete="off"
                    aria-label="Public GitHub repository URL"
                  />
                </div>

                <div className="np-composer-bottom">
                  <div className="np-composer-left">
                    <button
                      type="button"
                      className="np-select-repo-btn"
                      onClick={() => setPopoverOpen((prev) => !prev)}
                      aria-expanded={popoverOpen}
                      aria-haspopup="listbox"
                    >
                      <GitHubIcon size={15} />
                      <span>Select from GitHub</span>
                    </button>

                    <span className="np-public-pill">Public repo</span>
                  </div>

                  <button
                    type="submit"
                    className="np-analyze-btn"
                    disabled={loading || !hasUrl || !isUrlValid}
                  >
                    <span>Analyze</span>
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <line x1="7" y1="17" x2="17" y2="7" />
                      <polyline points="7 7 17 7 17 17" />
                    </svg>
                  </button>
                </div>
              </form>

              {popoverOpen && (
                <div className="np-popover" role="dialog" aria-label="Select a public GitHub repository">
                  <div className="np-popover-search-wrap">
                    <input
                      type="search"
                      className="np-popover-search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search your public repositories..."
                      autoFocus
                    />
                  </div>

                  <div className="np-popover-body">
                    {myRepos?.status === 'loading' && (
                      <p className="np-popover-state">Loading your GitHub repositories...</p>
                    )}

                    {myRepos?.status === 'error' && (
                      <div className="np-popover-state">
                        <p style={{ margin: '0 0 0.5rem' }}>{myRepos.error}</p>
                        {onReloadRepos && (
                          <button type="button" className="status-link" onClick={onReloadRepos}>
                            Try again
                          </button>
                        )}
                      </div>
                    )}

                    {myRepos?.status === 'ready' && filteredRepos.length === 0 && (
                      <p className="np-popover-state">
                        {searchQuery.trim()
                          ? 'No matching public repositories found.'
                          : 'No public repositories found on your GitHub account.'}
                      </p>
                    )}

                    {myRepos?.status === 'ready' && filteredRepos.length > 0 && (
                      <ul className="np-popover-list" role="listbox">
                        {filteredRepos.map((repo) => (
                          <li key={repo.id}>
                            <button
                              type="button"
                              className="np-popover-item"
                              onClick={() => handleSelectRepo(repo.url)}
                            >
                              <div className="np-popover-item-main">
                                <span className="np-popover-repo-name">{repo.fullName}</span>
                                <span className="np-popover-badge">Public</span>
                              </div>
                              <div className="np-popover-item-meta">
                                {repo.language && <span>{repo.language}</span>}
                                {repo.language && repo.updatedAt && <span aria-hidden="true">·</span>}
                                {repo.updatedAt && <span>Updated {formatUpdatedDate(repo.updatedAt)}</span>}
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>

            {showInlineInvalid && (
              <p className="np-inline-hint" role="status">
                Enter a valid github.com repository URL (for example, https://github.com/owner/repo).
              </p>
            )}

            {error && (
              <div className="np-error-box" role="alert">
                <span>{error}</span>
                {onRetry && hasUrl && isUrlValid && (
                  <button type="button" className="status-link" onClick={onRetry}>
                    Try again
                  </button>
                )}
              </div>
            )}

            <p className="np-privacy">
              Uses Groq free-tier AI; code sent for analysis may be logged under provider free-tier terms. Public GitHub repositories only.
            </p>

            <ul className="np-hints" aria-label="What ImpactOS helps you do">
              <li className="np-hint">
                <span className="np-hint-dot np-hint-peach" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#171717" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="16 18 22 12 16 6" />
                    <polyline points="8 6 2 12 8 18" />
                  </svg>
                </span>
                <span>Understand your code</span>
              </li>
              <li className="np-hint">
                <span className="np-hint-dot np-hint-lavender" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#171717" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </span>
                <span>Practise interviews</span>
              </li>
              <li className="np-hint">
                <span className="np-hint-dot np-hint-sage" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#171717" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                    <polyline points="16 7 22 7 22 13" />
                  </svg>
                </span>
                <span>Improve your project</span>
              </li>
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
