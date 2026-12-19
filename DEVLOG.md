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

