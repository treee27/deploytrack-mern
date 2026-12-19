# DeployTrack

> A full-stack MERN application for tracking services and their deployments, with per-user data isolation and a live dashboard.

DeployTrack solves a common problem for small engineering teams: deployment history ends up scattered across chat messages, spreadsheets and memory. With DeployTrack, a user registers the services they run (for example `payments-api`), logs every deployment against them (version, environment, status, notes), and sees at a glance what is healthy, what failed, and what shipped last.

Built as a technical assessment for **Frigga Cloud Labs** using the MongoDB, Express.js, React.js and Node.js stack, developed with the **Code0** VS Code extension.

---

## Table of Contents

1. [Features](#features)
2. [Screenshots](#screenshots)
3. [Tech Stack](#tech-stack)
4. [Architecture](#architecture)
5. [Project Structure](#project-structure)
6. [Data Model](#data-model)
7. [API Reference](#api-reference)
8. [Security and Validation](#security-and-validation)
9. [Setup and Installation](#setup-and-installation)
10. [Running the Application](#running-the-application)
11. [Testing](#testing)
12. [AI Development Experience (Code0)](#ai-development-experience-code0)
13. [Design Decisions](#design-decisions)
14. [Known Limitations](#known-limitations)
15. [Future Improvements](#future-improvements)

---

## Features

**Authentication**
- Register and login with email and password
- Passwords hashed with bcrypt; sessions use JWT (7-day expiry)
- Protected routes on the API and the frontend; the session is restored on page refresh

**Services**
- Create, view, edit and delete services (name, description, repository URL, environment, status)
- Search by name, filter by environment and status
- Server-side pagination

**Deployments**
- Log deployments against a service (version, environment, status, notes)
- Filter by service, status and environment, with pagination
- Update a deployment's status and notes (for example mark a release as `rolled-back`)
- Delete deployments

**Dashboard**
- Total services and total deployments
- Deployment counts by status and by environment
- Most recent deployments and the latest deployment per service

**Quality**
- Input validation on both client and server (Zod on the server)
- Centralized error handling with consistent JSON errors
- Loading, empty and error states in the UI
- Automated tests for health, authentication and error handling

---

## Screenshots

### Login
![Login](docs/screenshots/login.png)

### Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Services
![Services](docs/screenshots/services.png)

![Create service](docs/screenshots/service-form.png)

### Deployments
![Deployments](docs/screenshots/deployments.png)

![Log deployment](docs/screenshots/deployment-form.png)

### Validation and Error Handling
![Validation error](docs/screenshots/validation-error.png)

### Data Isolation
A second user sees none of the first user's services or deployments.

![Data isolation](docs/screenshots/isolation.png)

### Automated Tests
![Tests](docs/screenshots/tests.png)

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Database | MongoDB Atlas, Mongoose |
| Backend | Node.js, Express.js |
| Frontend | React (Vite), React Router, Axios, plain CSS |
| Validation | Zod (server), client-side form validation |
| Auth and security | JWT, bcryptjs, Helmet, CORS |
| Testing | Jest, Supertest |
| Dev tooling | Nodemon, Morgan, dotenv, Code0 (VS Code extension) |

---

## Architecture

```
┌──────────────────┐   HTTP /api    ┌────────────────────────┐        ┌───────────────┐
│  React (Vite)    │ ─────────────► │  Express API           │ ─────► │ MongoDB Atlas │
│  client/         │ ◄───────────── │  server/               │ ◄───── │ (Mongoose)    │
└──────────────────┘   JSON + JWT   └────────────────────────┘        └───────────────┘
```

**Request flow on the server**

```
Request → Helmet / CORS / JSON parser → Router
        → auth middleware (JWT) → validation middleware (Zod)
        → controller → Mongoose model → Response
        → (any error) → centralized error handler → { success: false, message }
```

- **Frontend:** the Vite dev server proxies `/api` requests to the backend, so no CORS setup is needed in development. An Axios instance attaches the JWT to every request and redirects to the login page on a `401`.
- **Backend:** layered into routes, controllers, models and middleware. `app.js` (the Express app) is exported separately from `server.js` (which connects to the database and listens), so tests can import the app without opening a port.

---

## Project Structure

```
deploytrack-mern/
├── client/
│   ├── src/
│   │   ├── api/             # Axios instance and token handling
│   │   ├── context/         # AuthContext (session state)
│   │   ├── components/      # Layout, ProtectedRoute, DataTable, Modal, Pagination, ...
│   │   ├── pages/           # Login, Register, Dashboard, Services, Deployments
│   │   ├── App.jsx          # Routes
│   │   └── main.jsx
│   └── vite.config.js       # Dev proxy for /api
├── server/
│   ├── src/
│   │   ├── config/          # Database connection
│   │   ├── models/          # User, Service, Deployment
│   │   ├── controllers/     # auth, service, deployment, dashboard
│   │   ├── routes/          # Route definitions and validation schemas
│   │   ├── middleware/      # auth, validate, errorHandler
│   │   ├── app.js           # Express app (exported for tests)
│   │   └── server.js        # Entry point
│   ├── tests/               # Jest + Supertest suites and setup helpers
│   └── .env.example
├── docs/screenshots/
├── DEVLOG.md                # Log of Code0 sessions
└── README.md
```
<!-- CHECK: compare with your real folders and edit -->

---

## Data Model

**User**
| Field | Type | Notes |
|---|---|---|
| name | String | required |
| email | String | required, unique |
| password | String | bcrypt hash, `select: false` so it is never returned by default |

**Service**
| Field | Type | Notes |
|---|---|---|
| name | String | required |
| description | String | optional |
| repositoryUrl | String | optional, validated as a URL |
| environment | String | `development`, `staging`, `production` |
| status | String | `active`, `inactive`, `maintenance` |
| owner | ObjectId → User | required, indexed |

**Deployment**
| Field | Type | Notes |
|---|---|---|
| service | ObjectId → Service | required |
| deployedBy | ObjectId → User | set by the server from the token |
| environment | String | `development`, `staging`, `production` |
| version | String | optional |
| status | String | `pending`, `in-progress`, `success`, `failed`, `rolled-back`, `cancelled` |
| notes | String | optional, max 500 characters |

All models use `timestamps: true`.

---

## API Reference

All routes except register, login and health require the header `Authorization: Bearer <token>`.
Error responses always have the shape `{ "success": false, "message": "..." }`.

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account, returns a token and the user |
| POST | `/api/auth/login` | Log in, returns a token and the user |
| GET | `/api/auth/me` | Current user (protected) |

### Services
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/services` | Create a service |
| GET | `/api/services` | List. Query: `environment`, `status`, `q`, `page`, `limit` (default 10, max 50) |
| GET | `/api/services/:id` | Get one |
| PUT | `/api/services/:id` | Update |
| DELETE | `/api/services/:id` | Delete (also removes its deployments) |

### Deployments
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/deployments` | Log a deployment (the service must belong to you) |
| GET | `/api/deployments` | List. Query: `service`, `status`, `environment`, `page`, `limit` |
| GET | `/api/deployments/:id` | Get one |
| PATCH | `/api/deployments/:id` | Update `status` and `notes` only |
| DELETE | `/api/deployments/:id` | Delete |

### Dashboard
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard/stats` | Totals, counts by status and environment, recent deployments, latest per service |

### Other
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |

### Status codes used
`200` OK · `201` Created · `400` Validation or invalid id · `401` Missing or invalid token · `404` Not found (also returned for resources owned by someone else) · `409` Duplicate (for example email already registered) · `500` Unexpected error

### Example
```http
POST /api/services
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "payments-api",
  "description": "Handles payments",
  "repositoryUrl": "https://github.com/acme/payments",
  "environment": "production"
}
```

---

## Security and Validation

- **Password hashing:** bcrypt; the hash field is excluded from queries with `select: false`, and login requests it explicitly.
- **72-byte password limit:** bcrypt ignores input beyond 72 bytes, so validation rejects longer passwords instead of silently truncating them.
- **Generic login errors:** a wrong email and a wrong password return the same message, so attackers cannot tell which accounts exist.
- **Data isolation:** every service query is filtered by `owner`. Deployments carry no owner field, so every deployment query is scoped to the current user's service ids. Someone else's resource returns `404`, not `403`, so ids cannot be probed.
- **Mass-assignment protection:** `owner` and `deployedBy` are always set by the server from the verified token, never taken from the request body. Deployment updates accept only `status` and `notes`.
- **Input validation:** Zod schemas on every write route, enum checks, ObjectId checks (invalid ids return `400`), and `runValidators` on updates.
- **Regex-safe search:** the search term is escaped before it is used in a query.
- **Error handling:** one centralized handler maps Mongoose validation, cast and duplicate-key errors and JWT errors to proper status codes; internal messages are hidden for `5xx` in production.
- **Hardening:** Helmet headers, secrets only in environment variables, `.env` never committed.

---

## Setup and Installation

**Prerequisites**
- Node.js 18 or newer and npm
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (a database user, and your IP address allowed under Network Access)

**1. Clone the repository**
```bash
git clone https://github.com/treee27/deploytrack-mern.git
cd deploytrack-mern
```

**2. Install the backend**
```bash
cd server
npm install
```

**3. Configure environment variables**

Copy `server/.env.example` to `server/.env` and fill in the values:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/deploytrack?retryWrites=true&w=majority
MONGO_URI_TEST=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/deploytrack_test?retryWrites=true&w=majority
JWT_SECRET=<a long random string>
```

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `NODE_ENV` | `development`, `test` or `production` |
| `MONGO_URI` | Main database connection string |
| `MONGO_URI_TEST` | A **separate** database for tests. Its name must contain `test`; the test suite refuses to run otherwise |
| `JWT_SECRET` | Secret used to sign tokens |

Generate a secret with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**4. Install the frontend**
```bash
cd ../client
npm install
```

---

## Running the Application

Open two terminals.

**Terminal 1: API**
```bash
cd server
npm run dev
```
Expected output: `MongoDB connected: ...` and `Server listening on port 5000`.
Check `http://localhost:5000/api/health`.

**Terminal 2: Frontend**
```bash
cd client
npm run dev
```
Open `http://localhost:5173`, register an account, then:
1. Create a service on the **Services** page.
2. Log a deployment for it on the **Deployments** page.
3. Open the **Dashboard** to see the statistics.

**Production-style start of the API:** `cd server && npm start`

---

## Testing

```bash
cd server
npm test
```

The automated suite (Jest + Supertest, 18 tests) covers:
- Health check and the JSON 404 handler
- Registration (success, duplicate email, invalid body, password over 72 bytes)
- Login (success, wrong password, identical error messages for wrong email and password)
- The protected `/me` route with a valid, missing and tampered token
- Error-handler mapping (duplicate key, validation, cast and JWT errors, and hiding internal details in production)

The tests run against a **separate Atlas database** (`MONGO_URI_TEST`). A safety check refuses to run, and refuses to drop data, on any database whose name does not contain `test`.

**Manual API testing:** the service, deployment and dashboard endpoints were tested manually with Thunder Client, covering create, validation errors, invalid ids, filters, pagination, restricted PATCH fields, deletion, missing tokens, and second-user isolation (every read, update and delete of another user's data returns 404). Dashboard figures were checked against data with known counts.
<!-- CHECK: only keep statements you actually tested -->

**Frontend testing:** each flow (auth and session restore, CRUD, validation errors, filters, pagination, dashboard, second user) was exercised in the browser.

---

## AI Development Experience (Code0)

I used the **Code0 VS Code extension** in agent mode, with its plan-first workflow: Code0 proposes a plan, I review and approve it, and only then does it change code. For each task below I reviewed the plan, read the generated code, and verified behavior myself. The full session-by-session log is in [DEVLOG.md](./DEVLOG.md).

### 1. Data models (User, Service, Deployment)
**How Code0 helped:** generated the Mongoose schemas with required fields, enums, unique email, timestamps and references.
**What I verified:** I asked Code0 to audit its own output against a checklist (required/enum, password hiding, references). It reported that `password` lacked `select: false`.
**Outcome:** I fixed it and made login request the hash explicitly, so password hashes are never returned by default.

### 2. Express bootstrap and error handling
**How Code0 helped:** planned and generated the database connection, centralized error handler, health route, and the separate `app.js`/`server.js`.
**What I verified:** I rejected the first plan because it put `app.js` and `server.js` outside `src/`. After generation I found empty files, diagnosed it by listing files, restored the code, and checked that the error handler is registered last.
**Outcome:** the server starts only after the database connects, and errors map consistently to 400/401/404/409/500.

### 3. JWT authentication
**How Code0 helped:** implemented register and login, Zod validation middleware, bcrypt hashing, token signing and the auth middleware. A security-review helper agent found that bcryptjs truncates passwords beyond 72 bytes, so a byte-length rule was added.
**What I verified:** I read all generated files, fixed a 5xx message leak in the error handler that was outside the approved scope, and tested ten cases (duplicate email, invalid body, wrong credentials with identical messages, valid, missing and tampered tokens).
**Outcome:** secure auth with verified behavior and automated regression tests.

### 4. Services and Deployments APIs with the dashboard
**How Code0 helped:** built owner-scoped CRUD, filtering, search, pagination, and dashboard aggregations.
**What I verified:** I read the existing models first and corrected my prompt to use the real field names and enums. Code0's first run never created the route files (the API returned 404), so I diagnosed it and re-ran. When Code0 asked whether to widen scope to add a missing `notes` field, I chose to add it as optional. I reviewed that every query is scoped to the owner and that aggregations use an explicit `ObjectId`, then tested with a second user.
**Outcome:** complete API with confirmed data isolation.

### 5. React frontend
**How Code0 helped:** after reading the backend, generated the Axios client with token handling and 401 redirect, auth context, protected routes, reusable table/modal/confirm components, and the Login, Register, Services, Deployments and Dashboard pages.
**What I verified:** I reviewed plans against the real API shapes (PUT vs PATCH, field names, enums) and tested every flow in the browser, including validation errors and a second user.
**Outcome:** a working, easy-to-use interface connected to the API.
<!-- CHECK: edit sections 4 and 5 to match what actually happened, and delete anything that is not true -->

---

## Design Decisions

- **Ownership through services:** deployments have no `owner` field. Scoping them through the user's service ids avoids duplicated data that could drift out of sync, at the cost of an extra lookup per request.
- **404 instead of 403:** another user's resource looks the same as a nonexistent one, so ids cannot be probed.
- **App and server split:** lets Supertest import the Express app without starting a listener or connecting to the database.
- **Separate test database:** tests never touch real data, with a name check as a safety guard. I switched away from an in-memory MongoDB because its ~880 MB binary download timed out.
- **Plain CSS and no chart library:** keeps the frontend small and the code easy to explain.

---

## Known Limitations

- Automated tests cover auth, health and error handling; services, deployments and the dashboard were tested manually, and there are no automated frontend tests.
- No password reset, email verification or refresh tokens; the JWT is stored in `localStorage`.
- No roles or team sharing; all data is private to one user.
- No rate limiting on the auth routes.
- Deleting a service also deletes its deployments (no soft delete or undo).
- Not deployed; run it locally using the steps above.
<!-- CHECK: remove or add items so this list is accurate -->

---

## Future Improvements

- Automated API tests for services, deployments and the dashboard
- Team workspaces with roles (owner, member, viewer)
- Refresh tokens with httpOnly cookies
- Rate limiting and account lockout on login
- Webhooks or CI integration to log deployments automatically
- Deployment to a hosting provider with a CI pipeline

---

## Author

**Darshan Salunke**
GitHub: [@treee27](https://github.com/treee27)