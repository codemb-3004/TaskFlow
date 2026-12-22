// Input validation. Never trust data coming from the client.
import { PRIORITIES, STATUSES } from '../models/Task.js';
import { ApiError } from './ApiError.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function failIfAny(errors) {
  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, Object.values(errors)[0], errors);
  }
}

// Returns the value if it is a string, otherwise ''. This also blocks
// objects such as { "$ne": null } from reaching a database query.
const asString = (value) => (typeof value === 'string' ? value : '');

export function validateRegister(body = {}) {
  const name = asString(body.name).trim();
  const email = asString(body.email).trim().toLowerCase();
  const password = asString(body.password);
  const errors = {};

  if (name.length < 2 || name.length > 50) errors.name = 'Name must be 2 to 50 characters';
  if (!EMAIL_PATTERN.test(email) || email.length > 254) errors.email = 'Enter a valid email address';
  if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  // bcrypt silently ignores everything after 72 bytes, so reject longer passwords.
  else if (Buffer.byteLength(password) > 72) errors.password = 'Password is too long (max 72 bytes)';

  failIfAny(errors);
  return { name, email, password };
}

export function validateLogin(body = {}) {
  const email = asString(body.email).trim().toLowerCase();
  const password = asString(body.password);
  const errors = {};

  if (!email) errors.email = 'Email is required';
  if (!password) errors.password = 'Password is required';

  failIfAny(errors);
  return { email, password };
}

// Accepts only a real calendar date written as YYYY-MM-DD.
export function parseDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  // Rejects impossible dates such as 2026-02-31, which JavaScript would roll over.
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date;
}

// Builds a clean object containing only the fields a user is allowed to set.
// With partial = true (used by PATCH), missing fields are left unchanged.
export function validateTask(body = {}, { partial = false } = {}) {
  const data = {};
  const errors = {};
  const has = (field) => body[field] !== undefined;

  if (!partial || has('title')) {
    const title = asString(body.title).trim();
    if (!title) errors.title = 'Title is required';
    else if (title.length > 100) errors.title = 'Title cannot exceed 100 characters';
    data.title = title;
  }

  if (has('description')) {
    if (typeof body.description !== 'string') errors.description = 'Description must be text';
    else if (body.description.trim().length > 1000) errors.description = 'Description cannot exceed 1000 characters';
    else data.description = body.description.trim();
  }

  if (has('priority')) {
    if (!PRIORITIES.includes(body.priority)) errors.priority = `Priority must be one of: ${PRIORITIES.join(', ')}`;
    else data.priority = body.priority;
  }

  if (has('status')) {
    if (!STATUSES.includes(body.status)) errors.status = `Status must be one of: ${STATUSES.join(', ')}`;
    else data.status = body.status;
  }

  if (has('dueDate')) {
    if (body.dueDate === null || body.dueDate === '') data.dueDate = null;
    else {
      const date = parseDateOnly(body.dueDate);
      if (!date) errors.dueDate = 'Due date must be a valid date (YYYY-MM-DD)';
      else data.dueDate = date;
    }
  }

  failIfAny(errors);
  if (partial && Object.keys(data).length === 0) {
    throw new ApiError(400, 'Provide at least one field to update');
  }
  return data;
}
