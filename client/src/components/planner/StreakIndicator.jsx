export default function StreakIndicator({ streak }) {
  return (
    <div className="pl-streak-pill" title="Rest days do not break your streak">
      <span aria-hidden="true">●</span>
      <span>
        Streak: <strong>{streak}</strong> {streak === 1 ? 'day' : 'days'}
      </span>
      <span style={{ fontWeight: 400, color: '#52525b', fontSize: '0.75rem' }}>
        (rest days preserved)
      </span>
    </div>
  );
}
