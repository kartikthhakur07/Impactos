export default function WebsitePreview({ homepage, owner, repo }) {
  return (
    <section className="d-card">
      <div className="d-browser-chrome">
        <div className="d-window-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        {homepage && (
          <a
            href={homepage}
            target="_blank"
            rel="noreferrer"
            className="d-proj-sublink"
            style={{ margin: 0, fontSize: '0.78rem' }}
            aria-label="Open deployed website in new tab"
          >
            ↗
          </a>
        )}
      </div>

      <div className="d-browser-frame">
        {homepage ? (
          <iframe
            src={homepage}
            title={`${owner}/${repo} deployed preview`}
            className="d-iframe"
            sandbox="allow-scripts allow-same-origin"
            loading="lazy"
          />
        ) : (
          <div className="d-preview-fallback">
            <p className="item-desc" style={{ fontWeight: 500 }}>
              No deployed website URL set on this GitHub repository.
            </p>
            <p className="d-privacy-note">
              Add a Website URL in the repository&apos;s About settings on GitHub to preview it here.
            </p>
          </div>
        )}
      </div>

      <div className="d-preview-footer">
        <span className="d-preview-url">
          {homepage ? (
            <>
              Deployed website:{' '}
              <a href={homepage} target="_blank" rel="noreferrer">
                {homepage}
              </a>
            </>
          ) : (
            'Deployed website: Not set'
          )}
        </span>

        {homepage && (
          <a href={homepage} target="_blank" rel="noreferrer" className="d-visit-btn">
            Visit Site ↗
          </a>
        )}
      </div>
    </section>
  );
}
