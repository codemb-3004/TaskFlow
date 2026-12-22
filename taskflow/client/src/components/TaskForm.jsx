// Used for both creating (no task prop) and editing (task prop).
import { useState } from 'react';
import { PRIORITIES, STATUSES } from '../utils/constants.js';
import { toDateInput } from '../utils/date.js';
import { validateTaskForm } from '../utils/validation.js';
import { getErrorMessage } from '../api/client.js';
import Alert from './Alert.jsx';
import Field from './Field.jsx';

export default function TaskForm({ task, onSubmit, onCancel }) {
  const [values, setValues] = useState({
    title: task?.title ?? '',
    description: task?.description ?? '',
    priority: task?.priority ?? 'Medium',
    status: task?.status ?? 'Pending',
    dueDate: toDateInput(task?.dueDate),
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => setValues({ ...values, [event.target.name]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validateTaskForm(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setServerError('');
    try {
      await onSubmit({ ...values, dueDate: values.dueDate || null });
    } catch (error) {
      setServerError(getErrorMessage(error));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Alert message={serverError} />
      <Field label="Title" error={errors.title}>
        <input name="title" value={values.title} onChange={handleChange} maxLength={100} autoFocus />
      </Field>
      <Field label="Description">
        <textarea name="description" rows="4" value={values.description} onChange={handleChange} maxLength={1000} />
      </Field>
      <div className="form-row">
        <Field label="Priority">
          <select name="priority" value={values.priority} onChange={handleChange}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select name="status" value={values.status} onChange={handleChange}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Due date">
          <input type="date" name="dueDate" value={values.dueDate} onChange={handleChange} />
        </Field>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : task ? 'Save changes' : 'Create task'}
        </button>
      </div>
    </form>
  );
}
