// Due dates are calendar dates (no time). The API stores them as UTC midnight.

// The user's local date as YYYY-MM-DD.
export function todayString() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// "2026-12-25T00:00:00.000Z" -> "2026-12-25", the format <input type="date"> needs.
export const toDateInput = (isoString) => (isoString ? isoString.slice(0, 10) : '');

export const formatDate = (isoString, timeZone) =>
  new Date(isoString).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone });

export const formatDueDate = (isoString) => formatDate(isoString, 'UTC');

export const isOverdue = (task) =>
  Boolean(task.dueDate) && task.status !== 'Completed' && toDateInput(task.dueDate) < todayString();
