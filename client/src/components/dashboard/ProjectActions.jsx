export default function ProjectActions({
  vivaLoading,
  impLoading,
  onStartViva,
  onGetImprovements,
  vivaError,
  impError,
}) {
  return (
    <div>
      <div className="d-actions-row">
        <button
          type="button"
          className="d-btn-primary"
          disabled={vivaLoading || impLoading}
          onClick={onStartViva}
        >
          <span aria-hidden="true">▷</span>
          <span>{vivaLoading ? 'Preparing 5 viva questions...' : 'Five question viva'}</span>
        </button>

        <button
          type="button"
          className="d-btn-secondary"
          disabled={vivaLoading || impLoading}
          onClick={onGetImprovements}
        >
          <span aria-hidden="true">✦</span>
          <span>{impLoading ? 'Finding improvements...' : 'Get improvements (max 3)'}</span>
        </button>
      </div>

      {vivaError && (
        <p className="state-message state-error" role="alert">
          {vivaError}
        </p>
      )}
      {impError && (
        <p className="state-message state-error" role="alert">
          {impError}
        </p>
      )}
    </div>
  );
}
