// Turns URL query parameters into a MongoDB filter and sort order.
import { PRIORITIES, STATUSES } from '../models/Task.js';
import { ApiError } from './ApiError.js';
import { parseDateOnly } from './validators.js';

const SORT_FIELDS = ['createdAt', 'dueDate'];

// Stops user input such as ".*" from being treated as a regular expression.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// "Today" depends on the user's time zone, so the browser sends its own date.
export function startOfToday(today) {
  return parseDateOnly(today) ?? parseDateOnly(new Date().toISOString().slice(0, 10));
}

export function overdueFilter(today) {
  return { dueDate: { $lt: startOfToday(today) }, status: { $ne: 'Completed' } };
}

export function buildTaskQuery(userId, query) {
  const { search, status, priority, overdue, today, sortBy = 'createdAt', order = 'desc' } = query;

  // The user condition is always present: people only ever see their own tasks.
  const conditions = [{ user: userId }];

  if (typeof search === 'string' && search.trim()) {
    conditions.push({ title: { $regex: escapeRegex(search.trim().slice(0, 100)), $options: 'i' } });
  }
  if (status) {
    if (!STATUSES.includes(status)) throw new ApiError(400, 'Invalid status filter');
    conditions.push({ status });
  }
  if (priority) {
    if (!PRIORITIES.includes(priority)) throw new ApiError(400, 'Invalid priority filter');
    conditions.push({ priority });
  }
  if (overdue === 'true') conditions.push(overdueFilter(today));

  if (!SORT_FIELDS.includes(sortBy)) throw new ApiError(400, 'sortBy must be createdAt or dueDate');
  if (!['asc', 'desc'].includes(order)) throw new ApiError(400, 'order must be asc or desc');

  const direction = order === 'asc' ? 1 : -1;
  return { filter: { $and: conditions }, sort: { [sortBy]: direction, _id: direction }, sortBy };
}
