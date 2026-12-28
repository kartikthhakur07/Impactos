import { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';

const DAY_LABELS = [
  { id: 0, short: 'Sun' },
  { id: 1, short: 'Mon' },
  { id: 2, short: 'Tue' },
  { id: 3, short: 'Wed' },
  { id: 4, short: 'Thu' },
  { id: 5, short: 'Fri' },
  { id: 6, short: 'Sat' },
];

export default function PlannerPanel({ user, pendingImprovement, onClearPendingImprovement }) {
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });
  const [freeDays, setFreeDays] = useState([1, 2, 3, 4, 5]);
  const [minutesPerDay, setMinutesPerDay] = useState(30);
  const [creating, setCreating] = useState(false);

  const [email, setEmail] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [sendHourIst, setSendHourIst] = useState(19);
  const [savingSettings, setSavingSettings] = useState(false);
  const [reminderMsg, setReminderMsg] = useState('');

  async function loadPlanner() {
    setState({ status: 'loading', data: null, error: '' });
    try {
      const res = await apiFetch('/api/planner');
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not load planner.');
      }
      setState({ status: 'ready', data: payload, error: '' });

      if (payload.reminderSettings) {
        setEmail(payload.reminderSettings.email || '');
        setReminderEnabled(Boolean(payload.reminderSettings.enabled));
        setSendHourIst(payload.reminderSettings.send_hour_ist || 19);
      }
    } catch (err) {
      setState({
        status: 'error',
        data: null,
        error: err.message || 'Could not load planner.',
      });
    }
  }

  useEffect(() => {
    loadPlanner();
  }, [user?.id]);

  function toggleDay(dayId) {
    setFreeDays((prev) =>
      prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId].sort()
    );
  }

  async function handleCreatePlan(e) {
    e.preventDefault();
    if (!pendingImprovement) return;
    if (freeDays.length === 0) {
      setState((prev) => ({ ...prev, error: 'Pick at least one free day.' }));
      return;
    }

    setCreating(true);
    try {
      const res = await apiFetch('/api/planner/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          owner: pendingImprovement.owner,
          repo: pendingImprovement.repo,
          improvement: pendingImprovement.improvement,
          freeDays,
          minutesPerDay: Number(minutesPerDay),
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not create daily plan.');
      }
      if (onClearPendingImprovement) onClearPendingImprovement();
      await loadPlanner();
    } catch (err) {
      setState((prev) => ({ ...prev, error: err.message || 'Could not create daily plan.' }));
    } finally {
      setCreating(false);
    }
  }

  async function updateTask(taskId, patch) {
    try {
      const res = await apiFetch(`/api/planner/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not update task.');
      }
      await loadPlanner();
    } catch (err) {
      setState((prev) => ({ ...prev, error: err.message || 'Could not update task.' }));
    }
  }

  async function deleteTask(taskId) {
    try {
      const res = await apiFetch(`/api/planner/tasks/${taskId}`, { method: 'DELETE' });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not delete task.');
      }
      await loadPlanner();
    } catch (err) {
      setState((prev) => ({ ...prev, error: err.message || 'Could not delete task.' }));
    }
  }

  async function saveReminderSettings(e) {
    e.preventDefault();
    setSavingSettings(true);
    setReminderMsg('');
    try {
      const res = await apiFetch('/api/reminders/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          enabled: reminderEnabled,
          sendHourIst: Number(sendHourIst),
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not save reminder settings.');
      }
      setReminderMsg('Reminder settings saved.');
      await loadPlanner();
    } catch (err) {
      setReminderMsg(err.message || 'Could not save reminder settings.');
    } finally {
      setSavingSettings(false);
    }
  }

  if (state.status === 'loading') {
    return <p className="state-message state-loading">Loading your daily planner...</p>;
  }

  if (state.status === 'error' && !state.data) {
    return (
      <div>
        <p className="state-message state-error" role="alert">
          {state.error}
        </p>
        <button type="button" className="status-link" onClick={loadPlanner}>
          Try again
        </button>
      </div>
    );
  }

  const data = state.data || {};
  const todayTasks = data.todayTasks || [];
  const missedTasks = data.missedTasks || [];
  const allTasks = data.tasks || [];
  const heatmapDays = data.heatmapDays || [];
  const streak = data.streak || 0;

  return (
    <div className="planner">
      {state.error && (
        <p className="state-message state-error" role="alert">
          {state.error}
        </p>
      )}

      {pendingImprovement && (
        <section className="section planner-setup">
          <div className="item-head">
            <h2 className="section-title">Turn improvement into daily tasks</h2>
            {onClearPendingImprovement && (
              <button type="button" className="status-link" onClick={onClearPendingImprovement}>
                Cancel
              </button>
            )}
          </div>
          <p className="item-desc">
            <strong>{pendingImprovement.improvement.problem}</strong> ·{' '}
            <code>{pendingImprovement.improvement.file}</code>
          </p>

          <form className="form" onSubmit={handleCreatePlan}>
            <label className="label">Which days are you free?</label>
            <div className="days-row">
              {DAY_LABELS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={`day-chip ${freeDays.includes(d.id) ? 'day-chip-active' : ''}`}
                  onClick={() => toggleDay(d.id)}
                >
                  {d.short}
                </button>
              ))}
            </div>

            <label className="label" htmlFor="minutes-per-day">
              Minutes per free day
            </label>
            <input
              id="minutes-per-day"
              className="input"
              type="number"
              min={10}
              max={240}
              step={5}
              value={minutesPerDay}
              onChange={(e) => setMinutesPerDay(e.target.value)}
            />

            <div className="viva-actions">
              <button type="submit" className="button" disabled={creating}>
                {creating ? 'Creating dated tasks...' : 'Create dated tasks'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="section">
        <h2 className="section-title">Today ({data.todayIST} IST)</h2>
        {todayTasks.length === 0 ? (
          <p className="state-message state-empty">No pending tasks scheduled for today.</p>
        ) : (
          <ul className="list">
            {todayTasks.map((t) => (
              <li key={t.id} className="list-item">
                <div className="item-head">
                  <strong>{t.title}</strong>
                  <span className="item-desc">{t.estimated_minutes} min</span>
                </div>
                <p className="item-desc">
                  <strong>Done when:</strong> {t.done_when}
                </p>
                <div className="viva-actions">
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => updateTask(t.id, { status: 'done' })}
                  >
                    Mark done
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {missedTasks.length > 0 && (
        <section className="section">
          <h2 className="section-title">Missed tasks — reschedule?</h2>
          <p className="item-desc">
            Nothing is moved automatically. Accept the suggested free day or pick another date.
          </p>
          <ul className="list">
            {missedTasks.map((t) => (
              <li key={t.id} className="list-item">
                <div className="item-head">
                  <strong>{t.title}</strong>
                  <span className="item-desc">Was scheduled for {t.scheduled_date}</span>
                </div>
                <p className="item-desc">
                  <strong>Done when:</strong> {t.done_when}
                </p>
                <div className="viva-actions">
                  <button
                    type="button"
                    className="button"
                    onClick={() => updateTask(t.id, { scheduledDate: t.suggestedDate })}
                  >
                    Move to {t.suggestedDate}
                  </button>
                  <input
                    type="date"
                    className="input date-input"
                    value={t.scheduled_date}
                    onChange={(e) => {
                      if (e.target.value) updateTask(t.id, { scheduledDate: e.target.value });
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="section">
        <div className="item-head">
          <h2 className="section-title">Completed tasks heatmap (last 12 weeks)</h2>
          <span className="item-desc">
            Streak: <strong>{streak}</strong> {streak === 1 ? 'day' : 'days'} (rest days do not break your streak)
          </span>
        </div>
        <div className="heatmap-grid" aria-label="Completed tasks heatmap">
          {heatmapDays.map((d) => {
            const level = d.count === 0 ? 0 : d.count === 1 ? 1 : d.count === 2 ? 2 : 3;
            return (
              <span
                key={d.date}
                className={`heatmap-cell heatmap-l${level}`}
                title={`${d.date}: ${d.count} completed`}
              />
            );
          })}
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">Editable calendar</h2>
        {allTasks.length === 0 ? (
          <p className="state-message state-empty">
            No tasks scheduled yet. Open any improvement and click &ldquo;Plan daily tasks&rdquo;.
          </p>
        ) : (
          <ul className="list">
            {allTasks.map((t) => (
              <li key={t.id} className="list-item">
                <div className="item-head">
                  <strong className={t.status === 'done' ? 'task-done' : ''}>{t.title}</strong>
                  <span className="item-desc">
                    {t.owner}/{t.repo} · {t.estimated_minutes} min
                  </span>
                </div>
                <p className="item-desc">
                  <strong>Done when:</strong> {t.done_when}
                </p>
                <div className="viva-actions">
                  <input
                    type="date"
                    className="input date-input"
                    value={t.scheduled_date}
                    onChange={(e) => {
                      if (e.target.value) updateTask(t.id, { scheduledDate: e.target.value });
                    }}
                  />
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() =>
                      updateTask(t.id, { status: t.status === 'done' ? 'pending' : 'done' })
                    }
                  >
                    {t.status === 'done' ? 'Mark pending' : 'Mark done'}
                  </button>
                  <button
                    type="button"
                    className="status-link status-danger"
                    onClick={() => deleteTask(t.id)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="section">
        <h2 className="section-title">Evening email reminder (India time)</h2>
        <p className="item-desc">
          Sends at most one email per day in the evening (IST) only if you have pending tasks for today.
          {!data.smtpConfigured && ' Note: SMTP is not configured in server/.env yet.'}
        </p>
        <form className="form" onSubmit={saveReminderSettings}>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={(e) => setReminderEnabled(e.target.checked)}
            />
            <span>Enable evening email reminder</span>
          </label>
          <div className="input-row">
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              disabled={!reminderEnabled}
            />
            <select
              className="input hour-select"
              value={sendHourIst}
              onChange={(e) => setSendHourIst(Number(e.target.value))}
              disabled={!reminderEnabled}
            >
              <option value={18}>6:00 PM IST</option>
              <option value={19}>7:00 PM IST</option>
              <option value={20}>8:00 PM IST</option>
              <option value={21}>9:00 PM IST</option>
            </select>
            <button type="submit" className="button" disabled={savingSettings}>
              {savingSettings ? 'Saving...' : 'Save'}
            </button>
          </div>
          {reminderMsg && <p className="state-message state-loading">{reminderMsg}</p>}
        </form>
      </section>
    </div>
  );
}
