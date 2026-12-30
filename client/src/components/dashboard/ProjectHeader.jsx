import GitHubIcon from './GitHubIcon.jsx';

export default function ProjectHeader({ result }) {
  const repoTitle = result?.repo || 'New project';
  const ownerRepo = result ? `${result.owner}/${result.repo}` : 'Paste a public GitHub repository URL below';

  return (
    <header className="d-proj-header">
      <div>
        <p className="d-breadcrumb">
          <span>Projects</span>
          <span aria-hidden="true">&gt;</span>
          <span className="d-breadcrumb-current">{repoTitle}</span>
        </p>

        <div className="d-proj-title-row">
          <div className="d-gh-badge">
            <GitHubIcon size={24} />
          </div>

          <div>
            <div className="d-proj-name-line">
              <h1 className="d-proj-title">{repoTitle}</h1>
              {result && <span className="d-visibility-pill">Public</span>}
            </div>

            {result ? (
              <a
                href={result.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="d-proj-sublink"
              >
                <span>{ownerRepo}</span>
                <span aria-hidden="true">↗</span>
              </a>
            ) : (
              <p className="d-proj-sublink" style={{ margin: '0.25rem 0 0' }}>
                {ownerRepo}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Compact decorative ImpactOS developer character */}
      <svg
        viewBox="0 0 210 120"
        className="d-header-art"
        role="img"
        aria-label="ImpactOS developer working at a laptop"
      >
        <path d="M22 46 L10 38 M18 60 L6 60" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M62 72 C60 40, 82 26, 106 26 C130 26, 150 40, 148 72 Z" fill="#171717" />
        <path d="M70 72 C70 46, 86 34, 106 34 C126 34, 142 46, 142 72 Z" fill="#F5B49A" stroke="#171717" strokeWidth="2.2" />
        <circle cx="92" cy="54" r="9" fill="#FFFFFF" stroke="#171717" strokeWidth="2.2" />
        <circle cx="120" cy="54" r="9" fill="#FFFFFF" stroke="#171717" strokeWidth="2.2" />
        <circle cx="93" cy="55" r="4" fill="#171717" />
        <circle cx="121" cy="55" r="4" fill="#171717" />

        {/* Books */}
        <rect x="24" y="96" width="44" height="12" rx="4" fill="#FFFFFF" stroke="#171717" strokeWidth="2" />
        <rect x="28" y="84" width="38" height="12" rx="4" fill="#E5E1D8" stroke="#171717" strokeWidth="2" />

        {/* Laptop */}
        <rect x="64" y="68" width="84" height="44" rx="6" fill="#E5E1D8" stroke="#171717" strokeWidth="2.4" />
        <rect x="96" y="79" width="20" height="20" rx="4" fill="#171717" />
        <rect x="101" y="83" width="10" height="2.5" rx="1" fill="#FAF8F4" />
        <rect x="101" y="87.5" width="10" height="2.5" rx="1" fill="#FAF8F4" />
        <rect x="99" y="92" width="14" height="2.5" rx="1" fill="#FAF8F4" />

        {/* Mug */}
        <path d="M168 64 C166 58, 170 54, 168 48 M178 64 C176 58, 180 54, 178 48" fill="none" stroke="#171717" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M188 78 C196 78, 196 92, 188 92" fill="none" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="160" y="70" width="28" height="30" rx="5" fill="#F5B49A" stroke="#171717" strokeWidth="2.2" />
        <text x="174" y="89" textAnchor="middle" fontSize="9" fontWeight="700" fill="#171717">&lt;/&gt;</text>

        <line x1="10" y1="112" x2="198" y2="112" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </header>
  );
}
