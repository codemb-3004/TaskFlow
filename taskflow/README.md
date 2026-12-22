# TaskFlow – Smart Task Management System

A full-stack task manager: register, log in, organise tasks by priority, status and due date, and track progress on a dashboard. Built with React, Express and MongoDB.

## Problem statement

Work tracked in notes and memory gets missed. TaskFlow gives each person one private place to record tasks, see what is overdue and measure progress.

## Features

- Registration and login (bcrypt password hashing, JWT)
- Each user can see and change only their own tasks
- Create, view, edit and delete tasks; change status from the list
- Priority (Low, Medium, High), status (Pending, In Progress, Completed), due date
- Dashboard: total, pending, in progress, completed and overdue counts, plus status and priority charts
- Search by title, filter by status, priority and overdue, sort by created or due date
- Profile page, responsive layout, validation and error messages

## Technology stack

| Layer | Tools |
|---|---|
| Frontend | React 19, React Router 7, Axios, Vite 8, plain CSS |
| Backend | Node.js, Express 5, jsonwebtoken, bcryptjs, cors, dotenv |
| Database | MongoDB with Mongoose 9 |
| Testing | Node's built-in test runner, Postman collection |

## Screenshots

| Login | Dashboard |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Tasks | New task |
|---|---|
| ![Tasks](docs/screenshots/tasks.png) | ![New task](docs/screenshots/task-form.png) |

| Mobile | Task details |
|---|---|
| <img src="docs/screenshots/dashboard-mobile.png" width="260" alt="Mobile dashboard"> | ![Details](docs/screenshots/task-details.png) |

## Architecture

```
Browser (React)                Express API                        MongoDB
pages → api/ (Axios)  ──HTTP──▶ routes → middleware → controllers → Mongoose models ──▶ users, tasks
                      ◀──JSON──                  └─ error middleware
```

A request for tasks: the page calls `fetchTasks()`; Axios adds the token; `protect` verifies it and loads the user; `getTasks` builds a query that always includes that user's id; MongoDB returns the documents; React renders them.

## Folder structure

```
taskflow/
├── server/
│   ├── src/
│   │   ├── config/       env.js, db.js
│   │   ├── models/       User.js, Task.js
│   │   ├── controllers/  authController.js, taskController.js
│   │   ├── routes/       authRoutes.js, taskRoutes.js
│   │   ├── middleware/   authMiddleware.js, errorMiddleware.js
│   │   ├── utils/        ApiError.js, validators.js, taskQuery.js
│   │   ├── app.js        Express setup
│   │   └── server.js     connects to the database and listens
│   └── tests/api.test.js
├── client/
│   └── src/
│       ├── api/          Axios instance and request functions
│       ├── context/      AuthContext.jsx
│       ├── components/   reusable UI
│       ├── pages/        Login, Register, Dashboard, Tasks, Profile, NotFound
│       ├── utils/        dates, validation, custom hooks
│       ├── App.jsx       routes
│       └── index.css     all styles
├── docs/                 API, deployment, module guide, Postman, screenshots
└── INTERVIEW_PREPARATION.md
```

## Database schema

**users**

| Field | Type | Notes |
|---|---|---|
| name | String | required, 2-50 |
| email | String | required, unique index, lowercase |
| passwordHash | String | required, hidden from queries by default |
| createdAt, updatedAt | Date | automatic |

**tasks**

| Field | Type | Notes |
|---|---|---|
| user | ObjectId → User | required |
| title | String | required, max 100 |
| description | String | max 1000 |
| priority | String | enum, default Medium |
| status | String | enum, default Pending |
| dueDate | Date or null | stored as midnight UTC of the chosen day |
| createdAt, updatedAt | Date | automatic |

Indexes: `{user, createdAt}`, `{user, dueDate}`, `{user, status}`.

**Relationship:** one user has many tasks. Each task stores its owner's id (a *reference*). Tasks are not embedded inside the user document because the list can keep growing and tasks are queried and updated on their own.

## API endpoints

`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET|POST /api/tasks`, `GET|PATCH|DELETE /api/tasks/:id`, `GET /api/tasks/stats`, `GET /api/health`.

Full examples: [docs/API.md](docs/API.md).

## Installation

Requirements:

- Node.js 20.19+ or 22.12+ (`node -v`)
- MongoDB: either a free [Atlas](docs/DEPLOYMENT.md#2-mongodb-atlas-database) cluster (easiest) or MongoDB Community Server installed locally

```bash
cd server
npm install
cd ../client
npm install
```

## Environment configuration

In each folder copy `.env.example` to `.env` (Windows: `copy .env.example .env`, macOS/Linux: `cp .env.example .env`).

**server/.env**

| Variable | Meaning |
|---|---|
| PORT | API port, default 5000 |
| MONGODB_URI | Local or Atlas connection string |
| JWT_SECRET | **Required**, at least 32 characters |
| JWT_EXPIRES_IN | Token lifetime, default 7d |
| CLIENT_URL | Allowed frontend address(es) |
| MONGODB_URI_TEST | Database for tests, name must end in `_test` |

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**client/.env**: `VITE_API_URL=http://localhost:5000/api`

## Run it

Use two terminals.

```bash
# Terminal 1
cd server
npm run dev      # http://localhost:5000

# Terminal 2
cd client
npm run dev      # http://localhost:5173
```

Open http://localhost:5173 and create an account. There is no seeded data.

## Tests

```bash
cd server
npm test
```

14 integration tests run the real API against a real MongoDB. They **wipe** the database named in `MONGODB_URI_TEST`. They cover registration, duplicate email, login, wrong password, missing/forged/expired tokens, CRUD, search, filters, sorting, access by another user, dashboard and overdue counts, invalid input and database failure.

Production build of the frontend: `cd client && npm run build`.

## Security notes

- Passwords are hashed with bcrypt (cost 12); hashes are never returned.
- The JWT is kept in `localStorage`. This is simple, but **not the ideal production design**: any malicious script running on the page (XSS) could read it. A stronger design uses a short-lived token plus a refresh token in an `HttpOnly`, `Secure`, `SameSite` cookie, with CSRF protection.
- Logout removes the token from the browser. The server does not keep a revocation list, so a copied token stays valid until it expires (7 days).
- There is no rate limiting on login yet.

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) (MongoDB Atlas, Render, Vercel, CORS).

## Future improvements

- Rate limiting and security headers
- Cookie-based sessions with refresh tokens
- Pagination for long task lists
- Password reset and profile editing
- Frontend component tests and CI with GitHub Actions
- Tags, reminders, shared projects
