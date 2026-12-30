import { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';
import '../styles/planner.css';
import PlannerHeader from './planner/PlannerHeader.jsx';
import TodayTasks from './planner/TodayTasks.jsx';
import LearningHeatmap from './planner/LearningHeatmap.jsx';
import MonthlyCalendar from './planner/MonthlyCalendar.jsx';
import ReminderSettings from './planner/ReminderSettings.jsx';

const DAY_LABELS = [
  { id: 0, short: 'Sun' },
  { id: 1, short: 'Mon' },
  { id: 2, short: 'Tue' },
  { id: 3, short: 'Wed' },
  { id: 4, short: 'Thu' },
  { id: 5, short: 'Fri' },
  { id: 6, short: 'Sat' },
];

export default function PlannerPanel({
  user,
  pendingImprovement,
  onClearPendingImprovement,
  onNavigateToPlan,
}) {
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });
  const [freeDays, setFreeDays] = useState([1, 2, 3, 4, 5]);
  const [minutesPerDay, setMinutesPerDay] = useState(30);
  const [creating, setCreating] = useState(false);

  async function loadPlanner() {
    setState((prev) => ({ ...prev, status: prev.data ? 'ready' : 'loading', error: '' }));
    try {
      const res = await apiFetch('/api/planner');
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not load planner.');
      }
      setState({ status: 'ready', data: payload, error: '' });
    } catch (err) {
      setState((prev) => ({
        status: prev.data ? 'ready' : 'error',
        data: prev.data,
        error: err.message || 'Could not load planner.',
      }));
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

  async function handleToggleStatus(taskId, nextStatus) {
    try {
      const res = await apiFetch(`/api/planner/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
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

  async function handleReschedule(taskId, scheduledDate) {
    try {
      const res = await apiFetch(`/api/planner/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scheduledDate }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not reschedule task.');
      }
      await loadPlanner();
    } catch (err) {
      setState((prev) => ({ ...prev, error: err.message || 'Could not reschedule task.' }));
    }
  }

  async function handleDeleteTask(taskId) {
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

  if (state.status === 'loading') {
    return (
      <div className="pl-page">
        <PlannerHeader />
        <div className="d-skeleton-grid" aria-label="Loading planner">
          <div className="d-skeleton-box" />
          <div className="d-skeleton-box" />
        </div>
      </div>
    );
  }

  if (state.status === 'error' && !state.data) {
    return (
      <div className="pl-page">
        <PlannerHeader />
        <section className="pl-panel">
          <p className="state-message state-error" role="alert">
            {state.error}
          </p>
          <div>
            <button type="button" className="d-btn-secondary" onClick={loadPlanner}>
              Try again
            </button>
          </div>
        </section>
      </div>
    );
  }

  const data = state.data || {};

  return (
    <div className="pl-page">
      <PlannerHeader />

      {state.error && (
        <p className="state-message state-error" role="alert">
          {state.error}
        </p>
      )}

      {pendingImprovement && (
        <section className="pl-panel">
          <div className="pl-panel-head">
            <div>
              <h2 className="pl-panel-title">Turn improvement into daily tasks</h2>
              <span className="pl-panel-meta">
                {pendingImprovement.improvement.problem} ·{' '}
                <code>{pendingImprovement.improvement.file}</code>
              </span>
            </div>
            {onClearPendingImprovement && (
              <button type="button" className="status-link" onClick={onClearPendingImprovement}>
                Cancel
              </button>
            )}
          </div>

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
              <button type="submit" className="d-btn-primary" disabled={creating}>
                {creating ? 'Creating dated tasks...' : 'Create dated tasks'}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="pl-grid">
        <TodayTasks
          todayIST={data.todayIST}
          allTasks={data.tasks || []}
          missedTasks={data.missedTasks || []}
          onToggleStatus={handleToggleStatus}
          onReschedule={handleReschedule}
          onDelete={handleDeleteTask}
          onPlanTask={onNavigateToPlan}
        />

        <LearningHeatmap
          heatmapDays={data.heatmapDays || []}
          streak={data.streak || 0}
          tasks={data.tasks || []}
        />

        <MonthlyCalendar
          todayIST={data.todayIST}
          tasks={data.tasks || []}
          onToggleStatus={handleToggleStatus}
          onReschedule={handleReschedule}
          onDelete={handleDeleteTask}
          onPlanTask={onNavigateToPlan}
        />

        <ReminderSettings
          initialSettings={data.reminderSettings}
          smtpConfigured={Boolean(data.smtpConfigured)}
          onSaved={loadPlanner}
        />
      </div>
    </div>
  );
}
