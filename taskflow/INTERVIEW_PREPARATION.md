# TaskFlow interview preparation

## Before you start

You have less than a week, and this code was generated with AI help. Interviewers often ask you to change something live, so understand it by using it. Suggested plan:

| Day | Do this |
|---|---|
| 1 | Run the app. Use every screen with the browser's Network tab open. |
| 2 | Backend: read `app.js` → routes → `authMiddleware` → controllers → models. |
| 3 | Frontend: `main.jsx` → `App.jsx` → `AuthContext` → `api/` → `Tasks.jsx`. |
| 4 | Practise changes: add a priority "Urgent" (update both enum lists, the badge style and the priority chart), or add a new sort option. Run `npm test`. |
| 5 | Deploy. Rehearse the 2-minute explanation and the questions aloud. |

If asked how you built it, be straightforward, for example: *"I used an AI assistant to build it, then went through it module by module, ran the tests and made changes myself."* Say only what you have really done.

## 2-minute project explanation

> TaskFlow is a full-stack task management app. A user registers, logs in, and manages tasks with a title, description, priority, status and due date. A dashboard shows total, pending, in-progress, completed and overdue counts with two charts, and the task list supports search, filtering and sorting.
>
> The frontend is React with Vite, React Router for pages and Axios for requests. The backend is a REST API in Node and Express, organised into routes, middleware, controllers and models. Data is in MongoDB through Mongoose.
>
> For authentication, passwords are hashed with bcrypt and login returns a JWT. Protected routes verify it, and every task query includes the logged-in user's id, so one user cannot reach another's tasks. There are integration tests for that and for the other main flows.
>
> One decision I can discuss is that the token is in localStorage. It keeps the project simple, but it is exposed to XSS, so for production I would move to HttpOnly cookies with refresh tokens.

## Architecture explanation

Three tiers:

1. **React app** (static files in the browser). Pages call functions in `api/`. An Axios interceptor adds `Authorization: Bearer <token>`.
2. **Express API.** `cors` and `express.json` run first, then the router, then `protect` for private routes, then the controller. Any thrown error reaches `errorHandler`.
3. **MongoDB.** Two collections, `users` and `tasks`; each task references its owner.

**Example, creating a task:** `TaskForm` checks the title → `POST /api/tasks` → `protect` verifies the token and sets `req.user` → `createTask` validates the body and adds `user: req.user._id` → Mongoose validates and saves → `201` with the task → the popup closes and the page reloads its data.

## Questions and answers

### React

**1. How is your React app structured?**
Pages (screens), components (reusable pieces), context (auth), api (HTTP) and utils (helpers and hooks).

**2. Props vs state?**
Props are passed in by a parent and are read-only. State belongs to the component and re-renders it when changed. `TaskItem` receives `task` as a prop; `TaskForm` keeps the field values in state.

**3. How do you share the logged-in user?**
`AuthContext` with a `useAuth()` hook, which avoids passing `user` through every level.

**4. Where do you use `useEffect`?**
Loading data in `useApi`, the debounce timer, opening the `<dialog>`, and verifying the token on page load. Cleanup functions abort requests and clear timers.

**5. How do protected routes work?**
`ProtectedRoute` renders `<Outlet />` if there is a user, otherwise redirects to `/login` and remembers the requested page. It is for user experience; the backend enforces security.

**6. How does search avoid a request per keystroke?**
`useDebounce` waits 350 ms after typing stops. `AbortController` cancels older requests so a slow old reply cannot overwrite a newer one.

**7. Why are filters in the URL?**
They survive refresh, can be shared, and dashboard cards can link to a filtered list. I set `useTransitions={false}` on the router so the search input, whose value comes from the URL, updates immediately and keeps the cursor in place.

**8. Why does a list need `key`?**
React uses it to match items between renders. I use the database `_id`, which is stable.

### Node.js

**9. What is Node.js?**
A runtime that runs JavaScript outside the browser. It is event-driven and handles I/O without blocking, which suits APIs that mostly wait on a database.

**10. What does async/await do?**
It lets promise-based code read top to bottom. `await` pauses that function, not the whole server.

**11. When would you use `Promise.all`?**
For independent tasks. `getStats` runs the aggregation and the overdue count together.

**12. How do you handle secrets?**
They are in `.env`, loaded by dotenv, excluded by `.gitignore`; `.env.example` shows the names. `checkEnv()` stops startup if they are missing.

### Express

**13. What is middleware?**
A function that runs during a request and can respond, fail or call `next()`. Mine: `cors`, `express.json`, `protect`, `notFound`, `errorHandler`.

**14. Explain your MVC-style structure.**
Routes map URLs, controllers hold the logic, models define data. The React app is the view.

**15. How are errors handled?**
Controllers throw `ApiError` with a status code. Express 5 passes errors from async handlers to `errorHandler`, which also maps validation errors to 400, duplicates to 409 and database outages to 503.

**16. `req.params`, `req.query`, `req.body`?**
`params`: parts of the path (`/tasks/:id`). `query`: after `?` (`?status=Pending`). `body`: the JSON sent with POST or PATCH.

### MongoDB

**17. Why MongoDB?**
Tasks map naturally to documents and it works well with JavaScript. A relational database would also suit this data; I would choose SQL if it needed many joins or multi-record transactions.

**18. What is Mongoose?**
A library that adds schemas, validation and query methods on top of the MongoDB driver.

**19. How are users and tasks related?**
One-to-many. Each task stores the user's ObjectId.

**20. What indexes did you add and why?**
A unique index on `email`, and `{user, createdAt}`, `{user, dueDate}`, `{user, status}` on tasks because queries filter by user first. Indexes speed reads and slightly slow writes. Title search with a case-insensitive "contains" regex cannot use an index efficiently; at scale I would use Atlas Search.

**21. How are the dashboard numbers calculated?**
An aggregation: `$match` the user's tasks, then `$group` by status and priority. Overdue is a `countDocuments` with `dueDate < today` and status not Completed. Nothing is stored or hardcoded.

### REST APIs

**22. What makes your API RESTful?**
URLs name resources (`/tasks/:id`), HTTP methods name actions, requests are stateless and responses use standard status codes.

**23. Which status codes do you return?**
200, 201, 204, 400, 401, 404, 409, 413, 500 and 503.

**24. PUT vs PATCH?**
PUT replaces the whole resource; PATCH changes some fields. I use PATCH so changing status does not resend everything.

**25. What is CORS?**
A browser rule that blocks calls to another origin unless the server allows it. My API allows only the addresses in `CLIENT_URL`. It is not a replacement for authentication.

### JWT authentication

**26. What is in your token?**
A header, a payload (user id as `sub`, issue and expiry times) and a signature. The payload is readable by anyone, so it holds no sensitive data.

**27. How does the server trust it?**
It recomputes the signature with `JWT_SECRET`. A changed token fails verification.

**28. Why bcrypt and not plain SHA-256?**
bcrypt is deliberately slow and salts each password, which makes guessing expensive. I use cost 12, and limit passwords to 72 bytes because bcrypt ignores the rest.

**29. How does logout work, and what is its limit?**
The browser deletes the token. A stolen copy stays valid until expiry, since there is no server-side revocation list.

**30. Is localStorage safe for tokens?**
It is readable by any script on the page, so XSS could steal it. React escapes text by default, which lowers the risk. HttpOnly cookies are stronger but need CSRF protection.

**31. Why the same message for wrong email and wrong password?**
So the login form does not reveal which emails exist. Registration still reveals it through the 409, a trade-off that email verification would solve.

### CRUD

**32. Map CRUD to your app.**
Create `POST /tasks`, Read `GET /tasks` and `/tasks/:id`, Update `PATCH /tasks/:id`, Delete `DELETE /tasks/:id`.

**33. How do you prevent access to another user's task?**
Every lookup uses `{ _id, user: req.user._id }`, and the owner is never taken from the request body. A test confirms read, update and delete all return 404.

**34. How do you validate input?**
Quick checks in React, full checks in `validators.js`, and schema rules in Mongoose. Only allowed fields are copied, so a client cannot set `user` or `createdAt`.

### Git

**35. What is the difference between Git and GitHub?**
Git tracks versions locally; GitHub hosts repositories online.

**36. What is your basic workflow?**
`git status`, `git add`, `git commit`, `git push`; for a feature, a branch and then a pull request.

**37. What must not be committed here?**
`.env`, `node_modules` and `dist`. If a secret is committed, change it; deleting the file in a later commit leaves it in history.

**38. merge vs rebase?**
Merge joins histories with a merge commit. Rebase replays your commits on a new base for a straight history; avoid rebasing commits others already use.

## General follow-ups

**What was a challenging bug?**
Two real ones happened while this was built: (1) clicking "Tasks" in the sidebar cleared the filters but left old text in the search box, because the text was stored both in component state and in the URL. (2) After making the URL the only source, the cursor jumped while editing mid-text, because the router applied URL changes as a low-priority transition. `useTransitions={false}` fixed it. These were found by browser tests during the AI-assisted build, so describe them as such.

**What would you improve?**
Rate limiting, cookie-based sessions, pagination, frontend tests and CI.

**What does the app not do?**
No password reset, profile editing, pagination, sharing, notifications or token revocation. Do not claim these.
