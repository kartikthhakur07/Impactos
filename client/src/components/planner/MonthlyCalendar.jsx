import { useMemo, useState } from 'react';
import SelectedDateTasks from './SelectedDateTasks.jsx';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toDateStr(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export default function MonthlyCalendar({
  todayIST,
  tasks = [],
  onToggleStatus,
  onReschedule,
  onDelete,
  onPlanTask,
}) {
  const [initY, initM] = (todayIST || '2026-01-01').split('-').map(Number);
  const [viewYear, setViewYear] = useState(initY);
  const [viewMonth, setViewMonth] = useState(initM - 1); // 0-indexed
  const [selectedDate, setSelectedDate] = useState(todayIST);

  const tasksByDate = useMemo(() => {
    const map = new Map();
    for (const t of tasks) {
      if (!map.has(t.scheduled_date)) map.set(t.scheduled_date, []);
      map.get(t.scheduled_date).push(t);
    }
    return map;
  }, [tasks]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1));
    const startOffset = (firstOfMonth.getUTCDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const prevMonthDays = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();

    const cells = [];

    // Previous month trailing days
    for (let i = startOffset - 1; i >= 0; i -= 1) {
      const day = prevMonthDays - i;
      const dt = new Date(Date.UTC(viewYear, viewMonth - 1, day));
      cells.push({
        dateStr: dt.toISOString().slice(0, 10),
        day,
        inMonth: false,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({
        dateStr: toDateStr(viewYear, viewMonth, d),
        day: d,
        inMonth: true,
      });
    }

    // Next month leading days to fill complete rows
    const remainder = cells.length % 7;
    if (remainder !== 0) {
      const fill = 7 - remainder;
      for (let d = 1; d <= fill; d += 1) {
        const dt = new Date(Date.UTC(viewYear, viewMonth + 1, d));
        cells.push({
          dateStr: dt.toISOString().slice(0, 10),
          day: d,
          inMonth: false,
        });
      }
    }

    return cells;
  }, [viewYear, viewMonth]);

  function changeMonth(delta) {
    const dt = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth(dt.getUTCMonth());
  }

  function goToToday() {
    const [y, m] = todayIST.split('-').map(Number);
    setViewYear(y);
    setViewMonth(m - 1);
    setSelectedDate(todayIST);
  }

  const monthLabel = new Date(Date.UTC(viewYear, viewMonth, 1)).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  });

  const selectedTasks = tasksByDate.get(selectedDate) || [];

  return (
    <section className="pl-panel pl-col-calendar">
      <div className="pl-panel-head">
        <div>
          <h2 className="pl-panel-title">Calendar</h2>
          <span className="pl-panel-meta">Click any date to view or reschedule tasks</span>
        </div>
      </div>

      <div className="pl-cal-split">
        <div>
          <div className="pl-cal-nav">
            <span className="pl-cal-month">{monthLabel}</span>
            <div className="pl-cal-controls">
              <button type="button" className="pl-cal-btn" onClick={() => changeMonth(-1)} aria-label="Previous month">
                ‹
              </button>
              <button type="button" className="pl-cal-btn" onClick={goToToday}>
                Today
              </button>
              <button type="button" className="pl-cal-btn" onClick={() => changeMonth(1)} aria-label="Next month">
                ›
              </button>
            </div>
          </div>

          <div className="pl-cal-weekdays" aria-hidden="true">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="pl-cal-days">
            {calendarCells.map((cell) => {
              const dayTasks = tasksByDate.get(cell.dateStr) || [];
              const hasPending = dayTasks.some((t) => t.status === 'pending');
              const hasDone = dayTasks.some((t) => t.status === 'done');
              const isToday = cell.dateStr === todayIST;
              const isSelected = cell.dateStr === selectedDate;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  className={[
                    'pl-cal-day',
                    !cell.inMonth ? 'pl-cal-day-out' : '',
                    isToday ? 'pl-cal-day-today' : '',
                    isSelected ? 'pl-cal-day-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-label={`${cell.dateStr}, ${dayTasks.length} tasks`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedDate(cell.dateStr)}
                >
                  <span>{cell.day}</span>
                  <span className="pl-cal-dots" aria-hidden="true">
                    {hasPending && <span className="pl-dot-pending" />}
                    {hasDone && <span className="pl-dot-done" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <SelectedDateTasks
          selectedDate={selectedDate}
          tasksForDate={selectedTasks}
          onToggleStatus={onToggleStatus}
          onReschedule={onReschedule}
          onDelete={onDelete}
          onPlanTask={onPlanTask}
        />
      </div>
    </section>
  );
}
