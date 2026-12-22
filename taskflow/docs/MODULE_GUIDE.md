# Module guide

Read these in order with the code open. Each module answers: what, why, how, connections, key code, interview questions.

---

## 1. Server startup and configuration
`server.js`, `app.js`, `config/env.js`, `config/db.js`

- **What:** Loads settings, connects to MongoDB, starts Express.
- **Why:** The app should fail immediately, with a clear message, if a setting is missing.
- **How:** `server.js` runs `checkEnv()`, then `connectDB()`, then `app.listen()`. `app.js` registers middleware and routes.
- **Connections:** `app.js` imports the routers and error handlers. Tests import `app.js` without `server.js`, so they choose their own port and database.
- **Key code:** `express.json({ limit: '10kb' })` parses JSON bodies and rejects huge ones. `cors({ origin: env.clientUrls })` lets only your frontend call the API from a browser.
- **Questions:** What is middleware? Why separate `app` and `server`? What does CORS protect against, and what does it not? (It restricts browsers only; Postman ignores it.)

## 2. Models
`models/User.js`, `models/Task.js`

- **What:** The shape and rules of stored documents.
- **Why:** MongoDB itself would accept almost anything; Mongoose enforces types, required fields and enums.
- **How:** A schema defines fields; `mongoose.model()` gives methods such as `find` and `create`.
- **Connections:** Controllers call the models. `validators.js` reuses `PRIORITIES` and `STATUSES`.
- **Key code:** `select: false` on `passwordHash`; `toJSON` transform; `index({ user: 1, createdAt: -1 })`.
- **Questions:** Reference vs embed? What is an index and what does it cost? Is `unique` a validator? (No, it creates a unique index; a duplicate raises error code 11000.)

## 3. Authentication
`controllers/authController.js`, `routes/authRoutes.js`, `middleware/authMiddleware.js`

- **What:** Register, log in, and identify the user on later requests.
- **Why:** HTTP has no memory; each request must prove who sent it.
- **How:** Register hashes the password and saves the user. Login compares with `bcrypt.compare`. Both return a signed JWT containing the user id (`sub`). `protect` verifies it and sets `req.user`.
- **Connections:** Task routes use `router.use(protect)`; controllers read `req.user._id`; the Axios interceptor sends the token.
- **Key code:** `jwt.sign({ sub }, secret, { expiresIn })`; `jwt.verify(token, secret, { algorithms: ['HS256'] })`; `.select('+passwordHash')`.
- **Questions:** Hashing vs encryption? What is a salt? Can someone read a JWT? (Yes, it is only encoded and signed.) 401 vs 403?

## 4. Task CRUD
`controllers/taskController.js`, `routes/taskRoutes.js`

- **What:** Create, read, update, delete.
- **Why:** The core of the product.
- **How:** Routes map method + path to a function. `findOwnTask` searches by task id **and** user id.
- **Connections:** Uses `validators.js`, the Task model and `ApiError`.
- **Key code:** `Task.create({ ...data, user: req.user._id })`: the owner comes from the token. `task.set(...)` then `task.save()` runs schema validation on update.
- **Questions:** PUT vs PATCH? How do you stop user A reading user B's task (IDOR)? Why 404 instead of 403? Why is `/stats` declared before `/:id`?

## 5. Search, filters, sorting and statistics
`utils/taskQuery.js`, `getStats`

- **What:** Turns query parameters into MongoDB queries and counts.
- **Why:** The database should do the filtering and counting on real data.
- **How:** Conditions are collected into `$and`. Stats use one aggregation grouped by status and priority, plus one count for overdue.
- **Connections:** `getTasks` and `getStats` share `overdueFilter`, so the card and the list always agree.
- **Key code:** `$regex` with `$options: 'i'`; `escapeRegex`; `$match` → `$group`; `Promise.all`.
- **Questions:** Why escape the search text? Why send `today` from the browser? (At 1 a.m. in India it is still yesterday in UTC.) How would you paginate?

## 6. Validation and error handling
`utils/validators.js`, `utils/ApiError.js`, `middleware/errorMiddleware.js`

- **What:** Rejects bad input and formats every error the same way.
- **Why:** Clients cannot be trusted, and internal details must not leak.
- **How:** Controllers `throw`. Express 5 forwards errors from async functions to the error handler.
- **Connections:** The frontend reads `message` from every error response.
- **Key code:** `asString()` blocks `{ "$ne": null }` injection; the handler takes four arguments.
- **Questions:** Why validate on both sides? How did Express 4 handle async errors? (You needed try/catch and `next(err)`.)

## 7. Frontend API layer and auth state
`api/`, `context/AuthContext.jsx`

- **What:** All HTTP calls, and who is logged in.
- **Why:** Components should not repeat URLs, headers or token handling.
- **How:** A request interceptor adds the token; a response interceptor logs out on 401. Context shares `user`, `login`, `register`, `logout`.
- **Connections:** Pages call `api/` functions; `ProtectedRoute` and `Layout` read the context.
- **Key code:** `api.interceptors.request.use`; `createContext` / `useContext`; `import.meta.env.VITE_API_URL`.
- **Questions:** What problem does Context solve? Why is a frontend route guard not security?

## 8. Routing, pages and components
`App.jsx`, `pages/`, `components/`

- **What:** Screens and reusable pieces.
- **Why:** `TaskForm` serves create and edit; `TaskList` serves Dashboard and Tasks.
- **How:** Nested routes: `ProtectedRoute` → `Layout` → page (`<Outlet />`). Data flows down as props; events flow up as callbacks. After a change, the page reloads from the server.
- **Connections:** Pages use the hooks and API functions; `TaskDialogs` picks the popup.
- **Key code:** Controlled inputs; `key={task._id}` in lists; `<dialog>.showModal()`.
- **Questions:** Props vs state? Why keys? What is a controlled component?

## 9. Custom hooks
`utils/useApi.js`, `utils/useTaskActions.js`, `utils/useDebounce.js`

- **What:** Reusable stateful logic.
- **Why:** Loading, errors, cancelling and popups would otherwise be copied between pages.
- **How:** `useApi` runs a function in `useEffect` and aborts the old request when inputs change. `useDebounce` delays the search.
- **Connections:** Used by Dashboard, Tasks and Profile.
- **Key code:** `AbortController`; effect cleanup; `useCallback` to keep the function stable.
- **Questions:** What goes in the dependency array? What is a race condition here? Why does the effect run twice in development? (StrictMode.)

## 10. Testing
`server/tests/api.test.js`, Postman collection

- **What:** Automated checks of the API's behaviour.
- **Why:** To change code without silently breaking it.
- **How:** Starts the app on a free port, uses `fetch`, asserts status codes and bodies against a separate test database.
- **Connections:** Imports `app.js` and `config/db.js`.
- **Key code:** `before` / `after` hooks; `assert.equal`, `assert.deepEqual`.
- **Questions:** Unit vs integration test? Why a separate database?
