import { STATUSES } from '../utils/constants.js';
import { formatDueDate, isOverdue } from '../utils/date.js';
import Badge from './Badge.jsx';

export default function TaskItem({ task, onOpen, onStatusChange }) {
  const overdue = isOverdue(task);

  return (
    <li className={`task ${task.status === 'Completed' ? 'task-done' : ''}`}>
      <div className="task-main">
        <button type="button" className="task-title" onClick={() => onOpen('view', task)}>
          {task.title}
        </button>
        {task.description && <p className="task-description">{task.description}</p>}
        <div className="task-meta">
          <Badge value={task.priority} />
          <span className={overdue ? 'due due-overdue' : 'due'}>
            {task.dueDate ? `${overdue ? 'Overdue · ' : 'Due '}${formatDueDate(task.dueDate)}` : 'No due date'}
          </span>
        </div>
      </div>
      <div className="task-actions">
        <select
          className={`status-select status-${task.status.toLowerCase().replace(' ', '-')}`}
          value={task.status}
          onChange={(event) => onStatusChange(task, event.target.value)}
          aria-label={`Status of ${task.title}`}
        >
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button type="button" className="btn btn-small" onClick={() => onOpen('edit', task)}>Edit</button>
        <button type="button" className="btn btn-small btn-danger-outline" onClick={() => onOpen('delete', task)}>
          Delete
        </button>
      </div>
    </li>
  );
}
