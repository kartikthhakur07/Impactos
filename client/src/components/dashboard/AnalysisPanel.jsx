import { useState } from 'react';

const TECH_ICON_SLUGS = [
  ['react', 'react'],
  ['vite', 'vite'],
  ['next', 'nextdotjs'],
  ['tailwind', 'tailwindcss'],
  ['typescript', 'typescript'],
  ['javascript', 'javascript'],
  ['express', 'express'],
  ['node', 'nodedotjs'],
  ['postgres', 'postgresql'],
  ['supabase', 'supabase'],
  ['mongodb', 'mongodb'],
  ['mongoose', 'mongoose'],
  ['prisma', 'prisma'],
  ['python', 'python'],
  ['fastapi', 'fastapi'],
  ['django', 'django'],
  ['flask', 'flask'],
  ['docker', 'docker'],
  ['redis', 'redis'],
  ['graphql', 'graphql'],
  ['mermaid', 'mermaid'],
  ['gsap', 'greensock'],
  ['gemini', 'googlegemini'],
  ['github', 'github'],
  ['html', 'html5'],
  ['css', 'css'],
];

function getTechSlug(name) {
  const lower = String(name || '').toLowerCase();
  for (const [keyword, slug] of TECH_ICON_SLUGS) {
    if (lower.includes(keyword)) return slug;
  }
  return null;
}

function classifyStackLayer(item) {
  const name = String(item.name || '').toLowerCase();
  const file = String(item.file || '').toLowerCase();

  if (
    file.startsWith('client/') ||
    file.startsWith('frontend/') ||
    /react|vite|next|vue|svelte|angular|tailwind|css|html|gsap|mermaid/.test(name)
  ) {
    return 'frontend';
  }
  return 'backend';
}

function TechBadge({ item }) {
  const [imgFailed, setImgFailed] = useState(false);
  const slug = getTechSlug(item.name);

  return (
    <div className="d-tech-item">
      <div className="d-tech-item-head">
        <span className="d-tech-logo-box">
          {slug && !imgFailed ? (
            <img
              src={`https://cdn.simpleicons.org/${slug}`}
              alt={`${item.name} logo`}
              className="d-tech-logo"
              loading="lazy"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <span className="d-tech-fallback">{item.name.slice(0, 2).toUpperCase()}</span>
          )}
        </span>
        <div className="d-tech-info">
          <strong>{item.name}</strong>
          <code className="file-tag">{item.file}</code>
        </div>
      </div>
      <p className="item-desc">{item.reason}</p>
    </div>
  );
}

export default function AnalysisPanel({ result, skippedItems }) {
  const [openConcept, setOpenConcept] = useState(null);
  const [openWeakness, setOpenWeakness] = useState(null);
  const [showFiles, setShowFiles] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const thesisAndSummary = [result.analysis.laymanThesis, result.analysis.summary]
    .filter(Boolean)
    .join(' ');

  const frontendStack = (result.analysis.techStack || []).filter(
    (item) => classifyStackLayer(item) === 'frontend'
  );
  const backendStack = (result.analysis.techStack || []).filter(
    (item) => classifyStackLayer(item) === 'backend'
  );

  return (
    <div className="d-analysis-stack">
      {/* 1. Single-paragraph Thesis + Summary & README Summary */}
      <section className="d-card">
        <h2 className="d-card-title">Project Thesis &amp; Summary</h2>
        <p className="section-body">{thesisAndSummary}</p>

        {result.analysis.readmeOverview && (
          <div className="d-readme-summary">
            <span className="d-meta-label" style={{ marginBottom: '0.25rem' }}>
              README Summary
            </span>
            <p className="item-desc">{result.analysis.readmeOverview}</p>
          </div>
        )}
      </section>

      {/* 2. Technical Stack with logos, split into Frontend and Backend */}
      <section className="d-card">
        <h2 className="d-card-title">Technical Stack</h2>
        <div className="d-stack-columns">
          <div>
            <p className="d-stack-heading">Frontend</p>
            {frontendStack.length === 0 ? (
              <p className="item-desc">No dedicated frontend packages detected in analyzed files.</p>
            ) : (
              <div className="d-tech-list">
                {frontendStack.map((item, idx) => (
                  <TechBadge key={idx} item={item} />
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="d-stack-heading">Backend &amp; Infrastructure</p>
            {backendStack.length === 0 ? (
              <p className="item-desc">No backend packages detected in analyzed files.</p>
            ) : (
              <div className="d-tech-list">
                {backendStack.map((item, idx) => (
                  <TechBadge key={idx} item={item} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. Clickable Technical Concepts */}
      <section className="d-card">
        <h2 className="d-card-title">Technical Concepts (Click to inspect)</h2>
        <div className="d-accordion-list">
          {result.analysis.keyConcepts.map((item, idx) => {
            const isOpen = openConcept === idx;
            return (
              <div key={idx} className={`d-accordion-item ${isOpen ? 'd-accordion-open' : ''}`}>
                <button
                  type="button"
                  className="d-accordion-btn"
                  aria-expanded={isOpen}
                  onClick={() => setOpenConcept(isOpen ? null : idx)}
                >
                  <span className="d-accordion-title">{item.concept}</span>
                  <span className="d-accordion-right">
                    <code className="file-tag">{item.file}</code>
                    <span aria-hidden="true">{isOpen ? '−' : '+'}</span>
                  </span>
                </button>
                {isOpen && (
                  <div className="d-accordion-body">
                    <p className="item-desc">{item.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Clickable Identified Weaknesses */}
      <section className="d-card">
        <h2 className="d-card-title">Identified Weaknesses (Click to inspect)</h2>
        <div className="d-accordion-list">
          {result.analysis.weakPoints.map((item, idx) => {
            const isOpen = openWeakness === idx;
            return (
              <div key={idx} className={`d-accordion-item ${isOpen ? 'd-accordion-open' : ''}`}>
                <button
                  type="button"
                  className="d-accordion-btn"
                  aria-expanded={isOpen}
                  onClick={() => setOpenWeakness(isOpen ? null : idx)}
                >
                  <span className="d-accordion-title">{item.issue}</span>
                  <span className="d-accordion-right">
                    <code className="file-tag">{item.file}</code>
                    <span aria-hidden="true">{isOpen ? '−' : '+'}</span>
                  </span>
                </button>
                {isOpen && (
                  <div className="d-accordion-body">
                    <p className="item-desc">{item.suggestion}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Commits & Pull Requests */}
      {(result.repoStats?.recentCommits?.length > 0 || result.repoStats?.recentPRs?.length > 0) && (
        <section className="d-card">
          <button
            type="button"
            className="d-disclosure-btn"
            aria-expanded={showHistory}
            onClick={() => setShowHistory((v) => !v)}
          >
            <h2 className="d-card-title" style={{ margin: 0 }}>
              Recent Commits &amp; Past Pull Requests
            </h2>
            <span>{showHistory ? 'Hide' : 'Show'}</span>
          </button>

          {showHistory && (
            <div style={{ marginTop: '1rem' }}>
              {result.repoStats.recentCommits?.length > 0 && (
                <ul className="list">
                  {result.repoStats.recentCommits.map((c, idx) => (
                    <li key={idx} className="list-item">
                      <div className="item-head">
                        <strong>{c.message}</strong>
                        <code className="file-tag">{c.sha}</code>
                      </div>
                      <p className="item-desc">
                        {c.author}
                        {c.date ? ` · ${new Date(c.date).toLocaleDateString()}` : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              {result.repoStats.recentPRs?.length > 0 && (
                <ul className="list" style={{ marginTop: '0.75rem' }}>
                  {result.repoStats.recentPRs.map((pr) => (
                    <li key={pr.number} className="list-item">
                      <div className="item-head">
                        <a href={pr.url} target="_blank" rel="noreferrer">
                          #{pr.number} {pr.title}
                        </a>
                        <span className="item-desc">by @{pr.author}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      {/* 7. Directory Layout & Source Files */}
      <section className="d-card">
        <button
          type="button"
          className="d-disclosure-btn"
          aria-expanded={showFiles}
          onClick={() => setShowFiles((v) => !v)}
        >
          <h2 className="d-card-title" style={{ margin: 0 }}>
            Directory Layout &amp; Source Files ({result.filesAnalyzed?.length || 0} analyzed)
          </h2>
          <span>{showFiles ? 'Hide' : 'Show'}</span>
        </button>

        {showFiles && (
          <div style={{ marginTop: '1rem' }}>
            {result.analysis.directoryLayout?.length > 0 && (
              <ul className="list" style={{ marginBottom: '0.75rem' }}>
                {result.analysis.directoryLayout.map((dir, idx) => (
                  <li key={idx} className="list-item">
                    <div className="item-head">
                      <code className="file-tag">{dir.folder}</code>
                    </div>
                    <p className="item-desc">{dir.purpose}</p>
                  </li>
                ))}
              </ul>
            )}

            <p className="item-desc">
              Analyzed files:{' '}
              {(result.filesAnalyzed || []).map((f) => f.path).join(', ')}
            </p>

            {skippedItems.length > 0 && (
              <ul className="skipped-list">
                {skippedItems.map((s) => (
                  <li key={s.key}>
                    {s.label}: {s.count}
                    {s.examples.length > 0 ? ` (e.g. ${s.examples.join(', ')})` : ''}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
