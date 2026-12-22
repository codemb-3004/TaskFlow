// Behaviour shared by the Dashboard and Tasks pages.
import { useState } from 'react';
import { updateTask } from '../api/tasks.js';
import { getErrorMessage } from '../api/client.js';

export function useTaskActions(reload) {
  const [dialog, setDialog] = useState(null);
  const [actionError, setActionError] = useState('');

  const openDialog = (type, task) => setDialog({ type, task });

  async function changeStatus(task, status) {
    setActionError('');
    try {
      await updateTask(task._id, { status });
      reload();
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  }

  return { dialog, setDialog, openDialog, changeStatus, actionError };
}
