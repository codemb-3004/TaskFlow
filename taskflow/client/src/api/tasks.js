import api from './client.js';
import { todayString } from '../utils/date.js';

// "today" tells the server the user's local date, used to decide what is overdue.
export const fetchTasks = (params = {}, signal) =>
  api.get('/tasks', { params: { ...params, today: todayString() }, signal }).then((res) => res.data.tasks);

export const fetchStats = (signal) =>
  api.get('/tasks/stats', { params: { today: todayString() }, signal }).then((res) => res.data);

export const createTask = (data) => api.post('/tasks', data).then((res) => res.data.task);
export const updateTask = (id, data) => api.patch(`/tasks/${id}`, data).then((res) => res.data.task);
export const deleteTask = (id) => api.delete(`/tasks/${id}`);
