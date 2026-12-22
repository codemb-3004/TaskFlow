// Express 5 passes errors thrown inside async functions to the error
// middleware automatically, so no try/catch is needed here.
import mongoose from 'mongoose';
import Task, { PRIORITIES, STATUSES } from '../models/Task.js';
import { ApiError } from '../utils/ApiError.js';
import { validateTask } from '../utils/validators.js';
import { buildTaskQuery, overdueFilter } from '../utils/taskQuery.js';

// Finds a task only if it belongs to the logged-in user.
async function findOwnTask(taskId, userId) {
  if (!mongoose.isValidObjectId(taskId)) throw new ApiError(400, 'Invalid task id');

  const task = await Task.findOne({ _id: taskId, user: userId });
  // 404 (not 403) so we do not reveal that another user's task exists.
  if (!task) throw new ApiError(404, 'Task not found');
  return task;
}

// GET /api/tasks
export async function getTasks(req, res) {
  const { filter, sort, sortBy } = buildTaskQuery(req.user._id, req.query);
  let tasks = await Task.find(filter).sort(sort);

  // MongoDB treats "no date" as the smallest value; show those tasks last instead.
  if (sortBy === 'dueDate') {
    tasks = [...tasks.filter((t) => t.dueDate), ...tasks.filter((t) => !t.dueDate)];
  }

  res.json({ count: tasks.length, tasks });
}

// POST /api/tasks
export async function createTask(req, res) {
  const data = validateTask(req.body);
  // The owner comes from the token, never from the request body.
  const task = await Task.create({ ...data, user: req.user._id });
  res.status(201).json({ task });
}

// GET /api/tasks/:id
export async function getTask(req, res) {
  const task = await findOwnTask(req.params.id, req.user._id);
  res.json({ task });
}

// PATCH /api/tasks/:id
export async function updateTask(req, res) {
  const task = await findOwnTask(req.params.id, req.user._id);
  task.set(validateTask(req.body, { partial: true }));
  await task.save(); // runs schema validation and updates updatedAt
  res.json({ task });
}

// DELETE /api/tasks/:id
export async function deleteTask(req, res) {
  const task = await findOwnTask(req.params.id, req.user._id);
  await task.deleteOne();
  res.status(204).end();
}

// GET /api/tasks/stats
export async function getStats(req, res) {
  const userId = req.user._id;

  // Two independent database queries, run in parallel.
  const [groups, overdue] = await Promise.all([
    Task.aggregate([
      { $match: { user: userId } },
      { $group: { _id: { status: '$status', priority: '$priority' }, count: { $sum: 1 } } },
    ]),
    Task.countDocuments({ user: userId, ...overdueFilter(req.query.today) }),
  ]);

  const zeroed = (keys) => Object.fromEntries(keys.map((key) => [key, 0]));
  const byStatus = zeroed(STATUSES);
  const byPriority = zeroed(PRIORITIES);
  let total = 0;

  for (const { _id, count } of groups) {
    byStatus[_id.status] += count;
    byPriority[_id.priority] += count;
    total += count;
  }

  res.json({
    total,
    pending: byStatus.Pending,
    inProgress: byStatus['In Progress'],
    completed: byStatus.Completed,
    overdue,
    byPriority,
  });
}
