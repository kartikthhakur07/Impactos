import TaskItem from './TaskItem.jsx';
import PlannerEmptyState from './PlannerEmptyState.jsx';

export default function SelectedDateTasks({
  selectedDate,
  tasksForDate,
  onToggleStatus,
  onReschedule,
  onDelete,
  onPlanTask,
}) {
  return (
    <div className="pl-selected-pane">
      <div className="pl-panel-head" style={{ marginBottom: '0.75rem' }}>
        <div>
          <h3 className="pl-panel-title" style={{ fontSize: '1rem' }}>
            {selectedDate}
          </h3>
          <span className="pl-panel-meta">
            {tasksForDate.length} {tasksForDate.length === 1 ? 'task' : 'tasks'} scheduled
          </span>
        </div>
      </div>

      {tasksForDate.length === 0 ? (
        <PlannerEmptyState
          kind="calendar"
          title="Nothing planned for this day."
          subtitle="Select another date or turn an improvement into tasks."
          actionLabel="Plan a task"
          onAction={onPlanTask}
        />
      ) : (
        <ul className="pl-task-list">
          {tasksForDate.map((task) => (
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
    </div>
  );
}
