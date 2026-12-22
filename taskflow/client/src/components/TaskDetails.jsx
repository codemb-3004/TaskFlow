// Read-only view of one task, with Edit and Delete (delete asks to confirm).
import { useState } from 'react';
import { getErrorMessage } from '../api/client.js';
import { formatDate, formatDueDate, isOverdue } from '../utils/date.js';
import Alert from './Alert.jsx';
import Badge from './Badge.jsx';

export default function TaskDetails({ task, confirmingDelete, onEdit, onDelete }) {
  const [confirming, setConfirming] = useState(confirmingDelete);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleDelete() {
    setBusy(true);
    setError('');
    try {
      await onDelete();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div>
      <Alert message={error} />
      <h3 className="details-title">{task.title}</h3>
      <div className="badges">
        <Badge value={task.status} />
        <Badge value={task.priority} />
        {isOverdue(task) && <Badge value="Overdue" />}
      </div>
      <p className="details-description">{task.description || 'No description.'}</p>
      <dl className="details-list">
        <dt>Due date</dt>
        <dd>{task.dueDate ? formatDueDate(task.dueDate) : 'Not set'}</dd>
        <dt>Created</dt>
        <dd>{formatDate(task.createdAt)}</dd>
        <dt>Last updated</dt>
        <dd>{formatDate(task.updatedAt)}</dd>
      </dl>

      {confirming ? (
        <div className="modal-actions">
          <span className="confirm-text">Delete this task permanently?</span>
          <button type="button" className="btn" onClick={() => setConfirming(false)}>Keep it</button>
          <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={busy}>
            {busy ? 'Deleting…' : 'Yes, delete'}
          </button>
        </div>
      ) : (
        <div className="modal-actions">
          <button type="button" className="btn btn-danger-outline" onClick={() => setConfirming(true)}>Delete</button>
          <button type="button" className="btn btn-primary" onClick={onEdit}>Edit task</button>
        </div>
      )}
    </div>
  );
}
