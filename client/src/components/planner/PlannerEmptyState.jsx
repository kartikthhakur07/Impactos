export default function PlannerEmptyState({ kind, title, subtitle, actionLabel, onAction }) {
  return (
    <div className="pl-empty">
      {kind === 'checklist' ? (
        <svg width="72" height="68" viewBox="0 0 72 68" fill="none" aria-hidden="true">
          <rect x="14" y="8" width="44" height="52" rx="7" fill="#FFFFFF" stroke="#171717" strokeWidth="2.2" />
          <path d="M24 23 L27 26 L33 20 M24 35 L27 38 L33 32 M24 47 L27 50 L33 44" stroke="#638D4E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="38" y1="23" x2="50" y2="23" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
          <line x1="38" y1="35" x2="50" y2="35" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
          <line x1="38" y1="47" x2="48" y2="47" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ) : (
        <svg width="72" height="68" viewBox="0 0 72 68" fill="none" aria-hidden="true">
          <rect x="10" y="14" width="52" height="44" rx="7" fill="#FFFFFF" stroke="#171717" strokeWidth="2.2" />
          <line x1="10" y1="26" x2="62" y2="26" stroke="#171717" strokeWidth="2" />
          <line x1="24" y1="9" x2="24" y2="17" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="48" y1="9" x2="48" y2="17" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="36" cy="42" r="7" fill="#F5B49A" stroke="#171717" strokeWidth="1.8" />
        </svg>
      )}

      <p className="pl-empty-title">{title}</p>
      <p className="pl-empty-sub">{subtitle}</p>

      {actionLabel && onAction && (
        <button type="button" className="d-btn-secondary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
