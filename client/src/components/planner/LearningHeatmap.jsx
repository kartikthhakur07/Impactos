import { useMemo, useState } from 'react';
import StreakIndicator from './StreakIndicator.jsx';

const WEEKDAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];

function getMondayIndex(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun..6=Sat
  return (dow + 6) % 7; // 0=Mon..6=Sun
}

function getMonthShort(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
  });
}

function getCompletedDateIST(isoTimestamp) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date(isoTimestamp));
}

export default function LearningHeatmap({ heatmapDays = [], streak = 0, tasks = [] }) {
  const [hoveredDay, setHoveredDay] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);

  const { weeks, monthHeaders } = useMemo(() => {
    if (!heatmapDays.length) return { weeks: [], monthHeaders: [] };

    const firstOffset = getMondayIndex(heatmapDays[0].date);
    const padded = [...Array(firstOffset).fill(null), ...heatmapDays];
    const cols = [];
    for (let i = 0; i < padded.length; i += 7) {
      cols.push(padded.slice(i, i + 7));
    }
    const last12 = cols.slice(-12);

    const headers = last12.map((col, idx) => {
      const firstReal = col.find(Boolean);
      if (!firstReal) return '';
      const label = getMonthShort(firstReal.date);
      const prevCol = idx > 0 ? last12[idx - 1].find(Boolean) : null;
      const prevLabel = prevCol ? getMonthShort(prevCol.date) : '';
      return label !== prevLabel ? label : '';
    });

    return { weeks: last12, monthHeaders: headers };
  }, [heatmapDays]);

  const activeInfo = hoveredDay || selectedDay;
  const selectedDayTasks = useMemo(() => {
    if (!selectedDay) return [];
    return (tasks || []).filter(
      (t) =>
        t.status === 'done' &&
        t.completed_at &&
        getCompletedDateIST(t.completed_at) === selectedDay.date
    );
  }, [selectedDay, tasks]);

  return (
    <section className="pl-panel pl-col-heatmap">
      <div className="pl-panel-head">
        <div>
          <h2 className="pl-panel-title">Learning activity</h2>
          <span className="pl-panel-meta">Last 12 weeks (completed tasks)</span>
        </div>
      </div>

      <div className="pl-heatmap-scroll">
        <div className="pl-hm-months">
          <span />
          {monthHeaders.map((m, idx) => (
            <span key={idx}>{m}</span>
          ))}
        </div>

        <div className="pl-hm-body">
          <div className="pl-hm-weekdays" aria-hidden="true">
            {WEEKDAY_LABELS.map((lbl, idx) => (
              <span key={idx}>{lbl}</span>
            ))}
          </div>

          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="pl-hm-week-col">
              {Array.from({ length: 7 }).map((_, rIdx) => {
                const cell = week[rIdx];
                if (!cell) {
                  return <span key={rIdx} style={{ height: '16px' }} />;
                }
                const level =
                  cell.count === 0 ? 0 : cell.count === 1 ? 1 : cell.count === 2 ? 2 : cell.count === 3 ? 3 : 4;
                const isSelected = selectedDay?.date === cell.date;

                return (
                  <button
                    key={cell.date}
                    type="button"
                    className={`pl-hm-cell pl-hm-l${level} ${isSelected ? 'pl-hm-cell-selected' : ''}`}
                    aria-label={`${cell.date}: ${cell.count} completed task${cell.count === 1 ? '' : 's'}`}
                    title={`${cell.date}: ${cell.count} completed`}
                    onMouseEnter={() => setHoveredDay(cell)}
                    onMouseLeave={() => setHoveredDay(null)}
                    onFocus={() => setHoveredDay(cell)}
                    onBlur={() => setHoveredDay(null)}
                    onClick={() => setSelectedDay(isSelected ? null : cell)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="pl-hm-footer">
        <StreakIndicator streak={streak} />

        <div className="pl-legend" aria-label="Activity intensity legend">
          <span>Less</span>
          <span className="pl-legend-box pl-hm-l0" />
          <span className="pl-legend-box pl-hm-l1" />
          <span className="pl-legend-box pl-hm-l2" />
          <span className="pl-legend-box pl-hm-l3" />
          <span className="pl-legend-box pl-hm-l4" />
          <span>More</span>
        </div>
      </div>

      {activeInfo && (
        <div className="pl-hm-tooltip">
          <strong>{activeInfo.date}</strong>: {activeInfo.count} completed task
          {activeInfo.count === 1 ? '' : 's'}
          {selectedDay && selectedDay.date === activeInfo.date && selectedDayTasks.length > 0 && (
            <ul className="plain-list" style={{ marginTop: '0.35rem' }}>
              {selectedDayTasks.map((t) => (
                <li key={t.id}>
                  {t.title} ({t.owner}/{t.repo})
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
