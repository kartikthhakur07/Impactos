export default function TaskItem({ task, onToggleStatus, onReschedule, onDelete }) {
  const isDone = task.status === 'done';

  return (
    <li className={`pl-task-item ${isDone ? 'pl-task-done' : ''}`}>
      <div className="pl-task-top">
        <button
          type="button"
          className={`pl-checkbox ${isDone ? 'pl-checkbox-checked' : ''}`}
          aria-label={isDone ? `Mark "${task.title}" as pending` : `Mark "${task.title}" as done`}
          aria-pressed={isDone}
          onClick={() => onToggleStatus(task.id, isDone ? 'pending' : 'done')}
        >
          {isDone && (
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 8.5 L6.5 12 L13 4.5" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>

        <div style={{ flex: 1, minWidth: 0 }}>
          <p className="pl-task-title">{task.title}</p>
          <div className="pl-task-meta">
            {task.owner}/{task.repo} · {task.estimated_minutes} min
          </div>
          <p className="pl-task-donewhen">
            <strong>Done when:</strong> {task.done_when}
          </p>
        </div>
      </div>

      <div className="pl-task-actions">
        <input
          type="date"
          className="input date-input"
          aria-label={`Reschedule "${task.title}"`}
          value={task.scheduled_date}
          onChange={(e) => {
            if (e.target.value && e.target.value !== task.scheduled_date) {
              onReschedule(task.id, e.target.value);
            }
          }}
        />
        {onDelete && (
          <button
            type="button"
            className="status-link status-danger"
            onClick={() => onDelete(task.id)}
          >
            Delete
          </button>
        )}
      </div>
    </li>
  );
}
