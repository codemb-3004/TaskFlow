// Shows whichever popup is open. dialog = null or { type, task }.
import { createTask, updateTask, deleteTask } from '../api/tasks.js';
import Modal from './Modal.jsx';
import TaskDetails from './TaskDetails.jsx';
import TaskForm from './TaskForm.jsx';

export default function TaskDialogs({ dialog, setDialog, onChanged }) {
  if (!dialog) return null;
  const { type, task } = dialog;
  const close = () => setDialog(null);

  // After any change: close the popup and ask the page to reload its data.
  const finish = () => {
    close();
    onChanged();
  };

  if (type === 'create' || type === 'edit') {
    return (
      <Modal title={type === 'create' ? 'New task' : 'Edit task'} onClose={close}>
        <TaskForm
          task={task}
          onCancel={close}
          onSubmit={async (data) => {
            await (task ? updateTask(task._id, data) : createTask(data));
            finish();
          }}
        />
      </Modal>
    );
  }

  return (
    <Modal title="Task details" onClose={close}>
      <TaskDetails
        task={task}
        confirmingDelete={type === 'delete'}
        onEdit={() => setDialog({ type: 'edit', task })}
        onDelete={async () => {
          await deleteTask(task._id);
          finish();
        }}
      />
    </Modal>
  );
}
