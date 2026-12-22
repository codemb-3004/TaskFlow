// Integration tests: real Express app + real MongoDB. Run with: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';

const uri = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/taskflow_test';
if (!/_test(\?|$)/.test(uri)) throw new Error('MONGODB_URI_TEST database name must end in "_test"');
process.env.JWT_SECRET ||= 'test-only-secret-that-is-long-enough-123456';

const { default: app } = await import('../src/app.js');
const { connectDB } = await import('../src/config/db.js');
const { default: mongoose } = await import('mongoose');
const { default: jwt } = await import('jsonwebtoken');

let server;
let base;
let alice;
let bob;
let taskId;

async function api(method, path, { token, body, raw } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: raw ?? (body && JSON.stringify(body)),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

before(async () => {
  await connectDB(uri);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((model) => model.init())); // build indexes
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  server.close();
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('registration succeeds and never returns the password hash', async () => {
  const res = await api('POST', '/auth/register', {
    body: { name: 'Alice', email: 'Alice@Example.com', password: 'password123' },
  });
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, 'alice@example.com');
  assert.equal(res.body.user.passwordHash, undefined);
  alice = res.body.token;

  const stored = await mongoose.connection.collection('users').findOne({ email: 'alice@example.com' });
  assert.notEqual(stored.passwordHash, 'password123');
  assert.match(stored.passwordHash, /^\$2[aby]\$12\$/);

  const other = await api('POST', '/auth/register', {
    body: { name: 'Bob', email: 'bob@example.com', password: 'password456' },
  });
  bob = other.body.token;
});

test('duplicate email is rejected', async () => {
  const res = await api('POST', '/auth/register', {
    body: { name: 'Again', email: 'alice@example.com', password: 'password123' },
  });
  assert.equal(res.status, 409);
});

test('empty and invalid registration data is rejected', async () => {
  const empty = await api('POST', '/auth/register', { body: {} });
  assert.equal(empty.status, 400);
  assert.deepEqual(Object.keys(empty.body.errors).sort(), ['email', 'name', 'password']);

  const long = await api('POST', '/auth/register', {
    body: { name: 'Long', email: 'long@example.com', password: 'x'.repeat(73) },
  });
  assert.equal(long.status, 400);
});

test('login succeeds; wrong password and unknown email give the same error', async () => {
  const ok = await api('POST', '/auth/login', { body: { email: 'alice@example.com', password: 'password123' } });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.passwordHash, undefined);

  const wrong = await api('POST', '/auth/login', { body: { email: 'alice@example.com', password: 'nope-nope' } });
  const unknown = await api('POST', '/auth/login', { body: { email: 'no@example.com', password: 'nope-nope' } });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.body.message, unknown.body.message);

  const injection = await api('POST', '/auth/login', { body: { email: { $ne: null }, password: 'x' } });
  assert.equal(injection.status, 400);
});

test('protected routes reject missing, forged and expired tokens', async () => {
  assert.equal((await api('GET', '/tasks')).status, 401);
  assert.equal((await api('GET', '/tasks/stats')).status, 401);
  assert.equal((await api('POST', '/tasks', { body: { title: 'x' } })).status, 401);
  assert.equal((await api('GET', '/auth/me')).status, 401);
  assert.equal((await api('GET', '/tasks', { token: 'abc.def.ghi' })).status, 401);

  const me = await api('GET', '/auth/me', { token: alice });
  const expired = jwt.sign({ sub: me.body.user._id, exp: 1 }, process.env.JWT_SECRET);
  assert.equal((await api('GET', '/tasks', { token: expired })).status, 401);
});

test('create a task with defaults and with all fields', async () => {
  const res = await api('POST', '/tasks', {
    token: alice,
    body: { title: 'Write report', description: 'Q4', priority: 'High', dueDate: day(-2), user: 'ignored' },
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.task.status, 'Pending');
  assert.ok(res.body.task.createdAt && res.body.task.updatedAt);
  taskId = res.body.task._id;

  await api('POST', '/tasks', { token: alice, body: { title: 'Buy milk', priority: 'Low' } });
  await api('POST', '/tasks', {
    token: alice,
    body: { title: 'Old finished job', status: 'Completed', dueDate: day(-5) },
  });
  await api('POST', '/tasks', {
    token: alice,
    body: { title: 'Plan sprint (v2)', status: 'In Progress', dueDate: day(3) },
  });
});

test('invalid task data is rejected', async () => {
  const cases = [
    {},
    { title: '   ' },
    { title: 'x'.repeat(101) },
    { title: 'x', priority: 'Urgent' },
    { title: 'x', status: 'Done' },
    { title: 'x', dueDate: '2026-02-31' },
    { title: 'x', description: 5 },
  ];
  for (const body of cases) {
    const res = await api('POST', '/tasks', { token: alice, body });
    assert.equal(res.status, 400, JSON.stringify(body));
  }
  assert.equal((await api('POST', '/tasks', { token: alice, raw: '{bad json' })).status, 400);
});

test('retrieve all tasks and one task', async () => {
  const list = await api('GET', '/tasks', { token: alice });
  assert.equal(list.status, 200);
  assert.equal(list.body.count, 4);
  assert.equal(list.body.tasks[0].title, 'Plan sprint (v2)'); // newest first

  const one = await api('GET', `/tasks/${taskId}`, { token: alice });
  assert.equal(one.body.task.title, 'Write report');
});

test('search, filter and sort use the database', async () => {
  const titles = async (query) =>
    (await api('GET', `/tasks?${query}`, { token: alice })).body.tasks.map((t) => t.title);

  assert.deepEqual(await titles('search=REPORT'), ['Write report']);
  assert.deepEqual(await titles('search=(v2)'), ['Plan sprint (v2)']);
  assert.deepEqual(await titles('search=.*'), []);
  assert.deepEqual(await titles('status=In%20Progress'), ['Plan sprint (v2)']);
  assert.deepEqual(await titles('priority=Low'), ['Buy milk']);
  assert.deepEqual(await titles('priority=High&status=Completed'), []);
  assert.deepEqual(await titles(`overdue=true&today=${day(0)}`), ['Write report']);
  assert.deepEqual(await titles('sortBy=createdAt&order=asc'),
    ['Write report', 'Buy milk', 'Old finished job', 'Plan sprint (v2)']);
  assert.deepEqual(await titles('sortBy=dueDate&order=asc'),
    ['Old finished job', 'Write report', 'Plan sprint (v2)', 'Buy milk']);
  assert.deepEqual(await titles('sortBy=dueDate&order=desc'),
    ['Plan sprint (v2)', 'Write report', 'Old finished job', 'Buy milk']);

  assert.equal((await api('GET', '/tasks?status=Nope', { token: alice })).status, 400);
  assert.equal((await api('GET', '/tasks?sortBy=passwordHash', { token: alice })).status, 400);
});

test('dashboard counts and overdue count are correct', async () => {
  const res = await api('GET', `/tasks/stats?today=${day(0)}`, { token: alice });
  assert.deepEqual(res.body, {
    total: 4, pending: 2, inProgress: 1, completed: 1, overdue: 1,
    byPriority: { Low: 1, Medium: 2, High: 1 },
  });

  // A task due today is not overdue yet; the next day it is.
  const onDueDay = await api('GET', `/tasks/stats?today=${day(-2)}`, { token: alice });
  assert.equal(onDueDay.body.overdue, 0);

  const empty = await api('GET', '/tasks/stats', { token: bob });
  assert.equal(empty.body.total, 0);
});

test('update a task (partial update keeps other fields)', async () => {
  const res = await api('PATCH', `/tasks/${taskId}`, { token: alice, body: { status: 'Completed' } });
  assert.equal(res.status, 200);
  assert.equal(res.body.task.status, 'Completed');
  assert.equal(res.body.task.title, 'Write report');
  assert.equal(res.body.task.priority, 'High');

  const cleared = await api('PATCH', `/tasks/${taskId}`, { token: alice, body: { dueDate: null } });
  assert.equal(cleared.body.task.dueDate, null);

  assert.equal((await api('PATCH', `/tasks/${taskId}`, { token: alice, body: {} })).status, 400);
  assert.equal((await api('PATCH', `/tasks/${taskId}`, { token: alice, body: { title: '' } })).status, 400);
});

test("another user cannot read, change or delete someone else's task", async () => {
  assert.equal((await api('GET', `/tasks/${taskId}`, { token: bob })).status, 404);
  assert.equal((await api('PATCH', `/tasks/${taskId}`, { token: bob, body: { title: 'hacked' } })).status, 404);
  assert.equal((await api('DELETE', `/tasks/${taskId}`, { token: bob })).status, 404);
  assert.equal((await api('GET', '/tasks', { token: bob })).body.count, 0);

  const still = await api('GET', `/tasks/${taskId}`, { token: alice });
  assert.equal(still.body.task.title, 'Write report');
});

test('delete a task; missing and malformed ids are handled', async () => {
  assert.equal((await api('DELETE', `/tasks/${taskId}`, { token: alice })).status, 204);
  assert.equal((await api('GET', `/tasks/${taskId}`, { token: alice })).status, 404);
  assert.equal((await api('DELETE', `/tasks/${taskId}`, { token: alice })).status, 404);
  assert.equal((await api('GET', '/tasks/123', { token: alice })).status, 400);
  assert.equal((await api('GET', '/nothing')).status, 404);
});

test('database connection failure returns 503 (runs last)', async () => {
  assert.equal((await api('GET', '/health')).status, 200);
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();

  assert.equal((await api('GET', '/health')).status, 503);
  const res = await api('POST', '/auth/login', { body: { email: 'alice@example.com', password: 'password123' } });
  assert.equal(res.status, 503);
});
