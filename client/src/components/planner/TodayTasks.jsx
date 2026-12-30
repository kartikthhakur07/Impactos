import TaskItem from './TaskItem.jsx';
import PlannerEmptyState from './PlannerEmptyState.jsx';

function formatISTDateLabel(istDate) {
  if (!istDate) return '';
  const [y, m, d] = istDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export default function TodayTasks({
  todayIST,
  allTasks,
  missedTasks,
  onToggleStatus,
  onReschedule,
  onDelete,
  onPlanTask,
}) {
  const todaysList = (allTasks || []).filter((t) => t.scheduled_date === todayIST);
  const completedToday = todaysList.filter((t) => t.status === 'done').length;
  const totalToday = todaysList.length;
  const pct = totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 0;

  return (
    <section className="pl-panel pl-col-today">
      <div className="pl-panel-head">
        <div>
          <h2 className="pl-panel-title">Today&apos;s focus</h2>
          <span className="pl-panel-meta">{formatISTDateLabel(todayIST)} · IST</span>
        </div>
        {totalToday > 0 && (
          <span className="pl-panel-meta">
            <strong>{completedToday}</strong>/{totalToday} done
          </span>
        )}
      </div>

      {totalToday > 0 && (
        <div className="pl-progress-wrap">
          <div className="pl-progress-bar" aria-label={`Daily progress: ${pct}%`}>
            <div className="pl-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      {todaysList.length === 0 ? (
        <PlannerEmptyState
          kind="checklist"
          title="You're all caught up."
          subtitle="No pending tasks for today."
          actionLabel="Plan a task"
          onAction={onPlanTask}
        />
      ) : (
        <ul className="pl-task-list">
          {todaysList.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggleStatus={onToggleStatus}
              onReschedule={onReschedule}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}

      {missedTasks && missedTasks.length > 0 && (
        <div className="pl-missed-box">
          <p className="label" style={{ margin: '0 0 0.4rem' }}>
            Missed tasks ({missedTasks.length}) — reschedule?
          </p>
          <p className="d-privacy-note" style={{ marginBottom: '0.6rem' }}>
            Nothing moves automatically. Confirm a suggested free day or pick another date.
          </p>
          <ul className="pl-task-list">
            {missedTasks.map((t) => (
              <li key={t.id} className="pl-task-item" style={{ background: '#ffffff' }}>
                <p className="pl-task-title">{t.title}</p>
                <div className="pl-task-meta">Was scheduled for {t.scheduled_date}</div>
                <div className="pl-task-actions">
                  <button
                    type="button"
                    className="pl-cal-btn"
                    onClick={() => onReschedule(t.id, t.suggestedDate)}
                  >
                    Move to {t.suggestedDate}
                  </button>
                  <input
                    type="date"
                    className="input date-input"
                    value={t.scheduled_date}
                    onChange={(e) => {
                      if (e.target.value) onReschedule(t.id, e.target.value);
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="pl-peach-wave" aria-hidden="true" />
    </section>
  );
}
