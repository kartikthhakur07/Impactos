import { useState } from 'react';

export default function RepositoryOverview({ result }) {
  const [copied, setCopied] = useState(false);

  async function copySha() {
    try {
      await navigator.clipboard.writeText(result.commitSha);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <section className="d-card">
      <h2 className="d-card-title">Repository Overview</h2>

      <div className="d-meta-grid">
        <div className="d-meta-item">
          <span className="d-meta-label">Repository</span>
          <span className="d-meta-val">
            <a href={result.repoUrl} target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>
              {result.owner}/{result.repo} ↗
            </a>
          </span>
        </div>

        <div className="d-meta-item">
          <span className="d-meta-label">Source (commit)</span>
          <span className="d-meta-val">
            <code>{result.commitSha.slice(0, 7)}</code>
            <button type="button" className="d-copy-btn" onClick={copySha}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </span>
        </div>

        <div className="d-meta-item">
          <span className="d-meta-label">Branch</span>
          <span className="d-meta-val">
            <code>{result.defaultBranch}</code>
          </span>
        </div>

        <div className="d-meta-item">
          <span className="d-meta-label">License</span>
          <span className="d-meta-val">
            {result.repoStats?.license || 'None (All rights reserved)'}
          </span>
        </div>

        <div className="d-meta-item" style={{ borderBottom: 'none', paddingBottom: 0 }}>
          <span className="d-meta-label">Analysis</span>
          <span className="d-meta-val">
            {result.cached ? 'Saved cache' : result.model}
          </span>
        </div>

        <div className="d-meta-item" style={{ borderBottom: 'none', paddingBottom: 0 }}>
          <span className="d-meta-label">Issues Health</span>
          <span className="d-meta-val">
            {result.repoStats?.openIssues ?? '—'} open · {result.repoStats?.closedIssues ?? '—'} closed
          </span>
        </div>
      </div>
    </section>
  );
}
