# TaskFlow API

Base URL (local): `http://localhost:5000/api`

All bodies are JSON. Protected routes need this header:

```
Authorization: Bearer <token>
```

| Method | Path | Protected | Success | Purpose |
|---|---|---|---|---|
| GET | /health | No | 200 | Is the API and database up? |
| POST | /auth/register | No | 201 | Create an account |
| POST | /auth/login | No | 200 | Log in |
| GET | /auth/me | Yes | 200 | The logged-in user |
| GET | /tasks | Yes | 200 | List, search, filter, sort |
| POST | /tasks | Yes | 201 | Create a task |
| GET | /tasks/stats | Yes | 200 | Dashboard counts |
| GET | /tasks/:id | Yes | 200 | One task |
| PATCH | /tasks/:id | Yes | 200 | Update some fields |
| DELETE | /tasks/:id | Yes | 204 | Delete (empty response) |

## Errors

Every error has the same shape. `errors` appears only for field validation.

```json
{
  "message": "Title is required",
  "errors": {
    "title": "Title is required",
    "priority": "Priority must be one of: Low, Medium, High"
  }
}
```

| Status | Meaning |
|---|---|
| 400 | Invalid data, invalid JSON, invalid id or invalid query value |
| 401 | Missing, invalid or expired token; wrong email or password |
| 404 | Route or task not found (also returned for another user's task) |
| 409 | Email already registered |
| 413 | Request body over 10 KB |
| 500 | Unexpected server error (details are only in the server log) |
| 503 | Database unavailable |

## Authentication

### POST /auth/register

Rules: name 2-50 characters; valid email; password 8 characters to 72 bytes.

```json
{ "name": "Asha Rao", "email": "asha@example.com", "password": "password123" }
```

`201 Created`

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "_id": "6b2a1851c9859e1933e88627",
    "name": "Asha Rao",
    "email": "asha@example.com",
    "createdAt": "2026-12-22T06:27:29.834Z",
    "updatedAt": "2026-12-22T06:27:29.834Z"
  }
}
```

`409 Conflict`

```json
{ "message": "An account with this email already exists" }
```

### POST /auth/login

```json
{ "email": "asha@example.com", "password": "password123" }
```

`200 OK`: same shape as register. `401 Unauthorized`:

```json
{ "message": "Incorrect email or password" }
```

### GET /auth/me

`200 OK`: `{ "user": { ... } }`

## Tasks

| Field | Type | Rules |
|---|---|---|
| title | string | Required, up to 100 characters |
| description | string | Optional, up to 1000 characters |
| priority | string | `Low`, `Medium` (default), `High` |
| status | string | `Pending` (default), `In Progress`, `Completed` |
| dueDate | string or null | `YYYY-MM-DD`; `null` removes it |

### POST /tasks

```json
{ "title": "Prepare for interview", "priority": "High", "dueDate": "2026-12-28" }
```

`201 Created`

```json
{
  "task": {
    "_id": "6b2a1851c9859e1933e88628",
    "user": "6b2a1851c9859e1933e88627",
    "title": "Prepare for interview",
    "description": "",
    "priority": "High",
    "status": "Pending",
    "dueDate": "2026-12-28T00:00:00.000Z",
    "createdAt": "2026-12-22T06:27:29.883Z",
    "updatedAt": "2026-12-22T06:27:29.883Z"
  }
}
```

### GET /tasks

All query parameters are optional and can be combined.

| Parameter | Values | Default |
|---|---|---|
| search | Part of a title, any letter case | |
| status | `Pending`, `In Progress`, `Completed` | |
| priority | `Low`, `Medium`, `High` | |
| overdue | `true` | |
| sortBy | `createdAt`, `dueDate` (tasks without a date come last) | `createdAt` |
| order | `asc`, `desc` | `desc` |
| today | `YYYY-MM-DD`, the user's local date (used for overdue) | server's UTC date |

```
GET /tasks?search=interview&status=Pending&priority=High&sortBy=dueDate&order=asc
```

`200 OK`: `{ "count": 1, "tasks": [ { ... } ] }`

### GET /tasks/:id

`200 OK`: `{ "task": { ... } }`. `404`: `{ "message": "Task not found" }`

### PATCH /tasks/:id

Send only the fields to change.

```json
{ "status": "Completed" }
```

`200 OK`: `{ "task": { ... } }`

### DELETE /tasks/:id

`204 No Content`

### GET /tasks/stats?today=2026-12-22

Overdue means: due date before `today` and status is not Completed.

```json
{
  "total": 1,
  "pending": 1,
  "inProgress": 0,
  "completed": 0,
  "overdue": 0,
  "byPriority": { "Low": 0, "Medium": 0, "High": 1 }
}
```

## Postman

1. Import `docs/TaskFlow.postman_collection.json`.
2. Start the backend.
3. Run the whole collection in order (Collection Runner). Tokens and ids are saved automatically.

To test the deployed API, change the `baseUrl` collection variable.
