import TaskItem from './TaskItem.jsx';

export default function TaskList({ tasks, emptyMessage, onOpen, onStatusChange }) {
  if (tasks.length === 0) return <p className="empty">{emptyMessage}</p>;

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <TaskItem key={task._id} task={task} onOpen={onOpen} onStatusChange={onStatusChange} />
      ))}
    </ul>
  );
}
