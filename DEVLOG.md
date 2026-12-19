# Code0 Development Log

## 1. Mongoose models (User, Service, Deployment)
**Task:** Generate Mongoose schemas with validation for the three core entities.
**How Code0 helped:** Generated the models with required fields, enums for
status/environment, unique email, timestamps, and ObjectId refs between
Deployment, Service and User.
**What I independently verified:** Reviewed each schema by hand. Asked Code0 to
audit its own output against a checklist (required/enum, password hiding, refs).
Confirmed enums and refs were correct, but found that `password` was missing
`select: false`, so hashes would be returned by default in queries.
**Outcome:** Fixed it myself by adding `select: false` and a minlength rule.
Login will use `.select('+password')`. Models committed.

## 2. Express bootstrap, DB connection and centralized error handling
**Task:** Create the server foundation: DB config, error middleware, app/server split, health route.
**How Code0 helped:** Planned and generated db.js, errorHandler.js, app.js and
server.js, mapping Mongoose, duplicate-key and JWT errors to proper status codes.
**What I independently verified:** Reviewed the plan before approving and caught
that app.js/server.js were placed outside src/, so I had it corrected. Checked the
error handler has 4 params and is registered last. Ran the server and tested
/api/health, a JSON 404, and a deliberately wrong MONGO_URI.
**Outcome:** Server starts only after DB connects; app is exported separately for
Supertest. Added dev/start scripts myself.

## 3. JWT authentication (register, login, protected route)
**Task:** Implement auth with validation, hashing and token middleware.
**How Code0 helped:** Planned and generated Zod validation middleware, bcrypt
hashing, 7-day JWT signing, auth middleware and routes. Its Security Reviewer
agent found that bcryptjs truncates passwords beyond 72 bytes; Code0 added a
byte-length limit to the validation schema. It also flagged raw 5xx messages
leaking from the error handler.
**What I independently verified:** Read all five files. Tested 10 cases manually
(register, duplicate, invalid body, login success/failure with identical messages,
/me with valid, missing and tampered tokens). Confirmed in Atlas that passwords
are stored as bcrypt hashes.
**Outcome:** Auth works. I fixed the 5xx message leak myself in errorHandler.js
since it was outside the approved scope. Jest reported no tests yet; tests are
planned for the next phase.

## 4. Automated tests (auth, health, error handler)
**Task:** Add Jest + Supertest tests for the main API workflows.
**How Code0 helped / what I did:** [describe honestly: if you wrote these with
help from another source, say so; note what Code0 did, if anything]
**Problems found and fixed:** The in-memory MongoDB binary (~880 MB) timed out
during download, so I switched to a separate Atlas test database
(deploytrack_test) with a safety guard that refuses to run destructive cleanup
on any database whose name doesn't contain "test".
**Outcome:** 18 tests passing covering register, duplicate email, validation,
72-byte password limit, login, identical error messages, protected route with
valid/missing/tampered tokens, and error-handler status mapping.

## 5. Services CRUD with ownership scoping, filtering and pagination
**Task:** Build protected /api/services endpoints (create, list, get, update,
delete) where each user can only access their own services.
**How Code0 helped:** Planned and generated the controller, routes, Zod
validation schemas and the app.js mount. It made `owner` required and indexed on
the Service model, added regex-escaped name search, filters (environment, status)
and pagination with metadata (page, limit, total, pages).
**What I independently verified:** Before prompting, I read the existing Service
model and found it used `repositoryUrl` and the enums development/staging/
production, which differed from my initial assumptions, so I rewrote the prompt
with the real field names. My first attempt never produced the route files (the
API returned 404 for /api/services), so I diagnosed it by listing files and
grepping app.js, then re-ran with the corrected prompt. After generation I read
the controller to confirm every query is scoped by owner, then manually tested 10
cases: create, validation error, list, filter and search, get one, invalid id
(400), update, a second user accessing the first user's service (404 on get,
update and delete), missing token (401), and delete.
**Outcome:** All cases behaved as expected. Data isolation between users is
confirmed. [Add any bug you found or fixed here, e.g. runValidators on update.]

## 6. Deployments CRUD and dashboard statistics
**Task:** Build protected /api/deployments endpoints and /api/dashboard/stats,
where users only see deployments of services they own.
**How Code0 helped:** Planned and generated the controllers, routes and Zod
validation. Because the Deployment model has no owner field, it scoped every
query through the user's owned service ids. It also built the stats aggregations
(totals, counts by status and environment, recent deployments, latest deployment
per service) and set `deployedBy` from the verified user.
**Decision I made:** Code0 noticed the Deployment model had no `notes` field,
which my prompt assumed, and asked whether to widen scope. I chose to add an
optional, trimmed `notes` field (max 500 chars) so PATCH could persist notes.
**What I independently verified:** Before approving, I checked that the plan
used an explicit ObjectId in aggregations, limited PATCH to status and notes,
and mounted the routers before the 404 handler. After generation I read both
controllers and confirmed every query is scoped by owned service ids, that the
dashboard $lookup also filters by owner, and that deployedBy cannot come from the
request body. I re-ran the existing 18 tests (all passing) as a regression check,
then tested [N] manual cases: create, validation errors, bad ids, nonexistent
service (404), filters and pagination, PATCH restrictions, a second user getting
404 on create/get/patch/delete, missing token (401), delete, and a dashboard
check against 5 deployments with known counts.
**Outcome:** [Fill in: all cases behaved as expected / the bug you found and fixed.]
Dashboard numbers matched the data I created, and a second user's dashboard was
empty, confirming isolation.

## 7. React frontend (auth, services, deployments, dashboard)
**Task:** Build the client against the existing API.
**How Code0 helped:** Generated the API client with token handling and 401
redirect, auth context, protected routes, reusable table/modal/confirm components,
and the four pages, after reading the backend to match request/response shapes.
**What I independently verified:** Reviewed each plan before approving (real
field names and enums, PUT vs PATCH, no backend files in scope). Tested every
flow in the browser: auth and session restore, CRUD with validation errors,
filters and pagination, dashboard numbers against known data, and a second user
seeing no data. [Add bugs you found and fixed.]
**Outcome:** [Fill in.]