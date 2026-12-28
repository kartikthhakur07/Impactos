import { useEffect, useState } from 'react';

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

  return {
    valid: true,
    owner: parts[0],
    repo: parts[1].replace(/\.git$/, ''),
  };
}

export default function App() {
  const [repoUrl, setRepoUrl] = useState('');
  const [submitState, setSubmitState] = useState({ status: 'empty', message: '' });
  const [health, setHealth] = useState({ status: 'loading', data: null, error: null });

  async function checkHealth() {
    setHealth({ status: 'loading', data: null, error: null });
    try {
      const response = await fetch('/api/health');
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

  useEffect(() => {
    checkHealth();
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    const result = parseGitHubRepoUrl(repoUrl);

    if (!result.valid) {
      setSubmitState({ status: 'error', message: result.error });
      return;
    }

    setSubmitState({ status: 'loading', message: 'Checking repository URL...' });

    // Phase 1 only: URL validation is wired; repository analysis is built in the next phase.
    setSubmitState({
      status: 'ready',
      message: `Ready for ${result.owner}/${result.repo}. Repository analysis will be added in the next phase.`,
    });
  }

  return (
    <div className="page">
      <main>
        <header className="header">
          <p className="wordmark">Impactos</p>
          <h1 className="title">Understand, explain, and improve your project.</h1>
          <p className="subtitle">
            Paste a GitHub repository link to analyze your codebase, practise a viva, and plan daily work.
          </p>
        </header>

        <form className="form" onSubmit={handleSubmit} noValidate>
          <label className="label" htmlFor="github-url">
            GitHub repository URL
          </label>
          <div className="input-row">
            <input
              id="github-url"
              className="input"
              type="url"
              value={repoUrl}
              onChange={(e) => {
                setRepoUrl(e.target.value);
                if (submitState.status !== 'empty') {
                  setSubmitState({ status: 'empty', message: '' });
                }
              }}
              placeholder="https://github.com/username/repository"
              autoComplete="off"
            />
            <button
              className="button"
              type="submit"
              disabled={submitState.status === 'loading'}
            >
              {submitState.status === 'loading' ? 'Checking...' : 'Continue'}
            </button>
          </div>

          {submitState.status === 'empty' && (
            <p className="state-message state-empty">
              Enter a public GitHub repository URL to get started.
            </p>
          )}
          {submitState.status === 'loading' && (
            <p className="state-message state-loading">{submitState.message}</p>
          )}
          {submitState.status === 'error' && (
            <p className="state-message state-error" role="alert">
              {submitState.message}
            </p>
          )}
          {submitState.status === 'ready' && (
            <p className="state-message state-info">{submitState.message}</p>
          )}
        </form>
      </main>

      <footer className="footer">
        <div>
          {health.status === 'loading' && <span>Checking server connection...</span>}
          {health.status === 'error' && (
            <span className="status-error">
              Server offline ({health.error})
            </span>
          )}
          {health.status === 'ready' && (
            <span>
              Server:{' '}
              <span className="status-ok">online</span>
              {' · '}
              Database:{' '}
              <span className={health.data.database === 'connected' ? 'status-ok' : 'status-error'}>
                {health.data.database}
              </span>
              {health.data.databaseError ? ` (${health.data.databaseError})` : ''}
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
