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